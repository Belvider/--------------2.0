import { quizzesEnabled, readingStatus } from "@/lib/lesson-mode";
import { ProgressStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clearAuthCookie, requireUser } from "@/lib/auth";
import { recordLearningActivity } from "@/lib/learning-activity";
import { lockLearningProgress } from "@/lib/learning-lock";
import { parseModuleContentBlocks } from "@/lib/module-content";
import { resolveStoredProgress } from "@/lib/progress";
import { mergeTopics, readingKey, readState, topicSnapshot } from "@/lib/reading-state";
import { prisma } from "@/lib/prisma";

const progressSchema = z.object({
  moduleId: z.number().int().positive().max(2147483647),
  progressPct: z.number().min(0).max(100),
  topics: topicSnapshot.optional(),
  status: z.nativeEnum(ProgressStatus).optional()
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return clearAuthCookie(NextResponse.json({ error: "Не авторизовано" }, { status: 401 }));

    const rawModuleId = new URL(request.url).searchParams.get("moduleId");
    if (rawModuleId !== null) {
      const moduleId = Number(rawModuleId);
      if (!rawModuleId.trim() || !Number.isSafeInteger(moduleId) || moduleId <= 0 || moduleId > 2147483647) {
        return NextResponse.json({ error: "Некоректний ідентифікатор модуля" }, { status: 400 });
      }
      const learningModule = await prisma.module.findFirst({ where: { id: moduleId, isPublished: true }, select: { id: true } });
      if (!learningModule) return NextResponse.json({ error: "Модуль не знайдено" }, { status: 404 });
      const progress = await prisma.userProgress.findUnique({ where: { userId_moduleId: { userId: user.id, moduleId } } });
      return NextResponse.json({ progress: progress ? readingStatus(progress) : null });
    }

    const progress = await prisma.userProgress.findMany({
      where: { userId: user.id, module: { isPublished: true } },
      orderBy: { lastSeenAt: "desc" }
    });
    return NextResponse.json({ progress: progress.map(readingStatus) });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Помилка завантаження прогресу" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return clearAuthCookie(NextResponse.json({ error: "Не авторизовано" }, { status: 401 }));
    const parsed = progressSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Некоректні дані прогресу" }, { status: 400 });

    return await prisma.$transaction(async (tx) => {
      await lockLearningProgress(tx, user.id, parsed.data.moduleId);
      const learningModule = await tx.module.findFirst({
        where: { id: parsed.data.moduleId, isPublished: true },
        select: { id: true, updatedAt: true, contentBlocks: !!parsed.data.topics, _count: { select: { questions: true } } }
      });
      if (!learningModule) return NextResponse.json({ error: "Модуль не знайдено" }, { status: 404 });
      const hasQuiz = quizzesEnabled && learningModule._count.questions > 0;
      if (!quizzesEnabled && parsed.data.status === ProgressStatus.COMPLETED && parsed.data.progressPct < 100) {
        return NextResponse.json({ error: "Спочатку перегляньте всі теми" }, { status: 400 });
      }
      if (hasQuiz && parsed.data.status === ProgressStatus.COMPLETED) {
        return NextResponse.json({ error: "Для завершення цього модуля потрібно успішно скласти тест" }, { status: 400 });
      }
      const key = { userId_moduleId: { userId: user.id, moduleId: learningModule.id } };
      const existingProgress = await tx.userProgress.findUnique({
        where: key,
        select: { status: true, progressPct: true, completedAt: true }
      });
      let progressPct = parsed.data.progressPct;
      const topics = parsed.data.topics;
      let seen: number[] | null = null;
      if (topics) {
        if (topics.version !== learningModule.updatedAt.toISOString()) {
          return NextResponse.json({ error: "Матеріал змінився. Оновіть сторінку уроку." }, { status: 409 });
        }
        if (parseModuleContentBlocks(learningModule.contentBlocks).length !== topics.count ||
            Math.round(topics.seen.length * 100 / topics.count) !== progressPct) {
          return NextResponse.json({ error: "Кількість тем не відповідає прогресу." }, { status: 400 });
        }
        const setting = readingKey(user.id, learningModule.id);
        const row = await tx.appSetting.findUnique({ where: { key: setting }, select: { value: true } });
        const prior = readState(row?.value, topics.version, topics.count);
        const value = mergeTopics(prior, topics, existingProgress?.progressPct ?? 0);
        seen = value.seen;
        progressPct = Math.round((seen?.length ?? 0) * 100 / topics.count);
        if (progressPct >= (existingProgress?.progressPct ?? 0)) {
          await tx.appSetting.upsert({ where: { key: setting }, create: { key: setting, value }, update: { value } });
        }
      }
      const now = new Date();
      const resolvedProgress = resolveStoredProgress({
        existing: existingProgress,
        progressPct,
        hasQuiz,
        explicitStatus: quizzesEnabled ? parsed.data.status : undefined,
        now
      });
      const progress = await tx.userProgress.upsert({
        where: key,
        update: { ...resolvedProgress, lastSeenAt: now },
        create: { userId: user.id, moduleId: learningModule.id, ...resolvedProgress, lastSeenAt: now }
      });
      await recordLearningActivity(tx, user.id, learningModule.id);
      return NextResponse.json({ progress, ...(seen ? { seen } : {}) });
    }, { maxWait: 5000, timeout: 15000 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Помилка оновлення прогресу" }, { status: 500 });
  }
}
