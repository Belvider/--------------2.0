import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { lastVisitKey } from "@/lib/dashboard-preferences";
import { z } from "zod";
import { lockLearningProgress } from "@/lib/learning-lock";
import { parseModuleContentBlocks } from "@/lib/module-content";
import { placeSnapshot, readingKey, readState } from "@/lib/reading-state";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Увійдіть у свій акаунт." }, { status: 401 });
  const moduleId = (await request.json().catch(() => null))?.moduleId;
  if (!Number.isSafeInteger(moduleId) || moduleId < 1 || moduleId > 2147483647) {
    return NextResponse.json({ error: "Некоректний номер уроку." }, { status: 400 });
  }
  const lesson = await prisma.module.findFirst({ where: { id: moduleId, isPublished: true }, select: { id: true } });
  if (!lesson) return NextResponse.json({ error: "Урок недоступний." }, { status: 404 });
  // Opening a page doesn't earn credit for a topic or extend the daily streak.
  const key = lastVisitKey(user.id);
  await prisma.$transaction([
    prisma.appSetting.upsert({ where: { key }, create: { key, value: moduleId }, update: { value: moduleId } }),
    prisma.userProgress.updateMany({
      where: { moduleId, userId: user.id, status: "COMPLETED" },
      data: { lastSeenAt: new Date() }
    })
  ]);
  return NextResponse.json({ ok: true });
}


const placeRequest = z.object({
  moduleId: z.number().int().positive().max(2147483647),
  place: placeSnapshot
});

// Moving through a long catalog changes only the resume target. It never
// completes a topic, bumps the streak or displaces a newer lesson on the home page.
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Увійдіть у свій акаунт." }, { status: 401 });
  const parsed = placeRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некоректна позиція уроку." }, { status: 400 });
  const { moduleId, place: { version, count, topic, product } } = parsed.data;
  const key = readingKey(user.id, moduleId);
  return prisma.$transaction(async tx => {
    await lockLearningProgress(tx, user.id, moduleId);
    const lesson = await tx.module.findFirst({
      where: { id: moduleId, isPublished: true }, select: { updatedAt: true, contentBlocks: true }
    });
    if (!lesson) return NextResponse.json({ error: "Урок недоступний." }, { status: 404 });
    if (lesson.updatedAt.toISOString() !== version) return NextResponse.json({ error: "Урок оновлено." }, { status: 409 });
    const blocks = parseModuleContentBlocks(lesson.contentBlocks);
    const block = blocks[topic - 1];
    const model = product && block?.type === "productCatalog" ? block.products[product - 1] : undefined;
    if (count !== blocks.length || !block || (product && !model)) {
      return NextResponse.json({ error: "Такої теми або моделі немає в уроці." }, { status: 400 });
    }
    const row = await tx.appSetting.findUnique({ where: { key }, select: { value: true } });
    const existing = readState(row?.value, version, count);
    const position = model ? { topic, product, productName: model.title.slice(0, 240) } : { topic, product };
    const value = { version, count, place: position, seen: existing?.seen ?? null };
    await tx.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    return NextResponse.json({ ok: true });
  });
}
