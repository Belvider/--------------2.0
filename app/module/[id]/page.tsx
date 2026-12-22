import { quizzesEnabled } from "@/lib/lesson-mode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getModuleBlockAnchor, getProductAnchor } from "@/lib/content-anchors";
import { PortalShell } from "@/components/PortalShell";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { SavedProvider } from "@/components/home/SavedMaterials";
import { dashboardPreferences, personalPrefix } from "@/lib/dashboard-preferences";
import { readingKey, readState, resumePlace, seenAtProgress } from "@/lib/reading-state";
import { prisma } from "@/lib/prisma";
import { ModuleViewer } from "@/components/module/ModuleViewer";
import { requireAuthPageUser } from "@/lib/guards";
import { getReadingBlocks } from "@/lib/module-content";
import { getProgressStatusLabel } from "@/lib/progress";
import { getModuleDetails, getNextReadingLesson } from "@/lib/queries";
import { companionCatalog } from "@/lib/companion-catalog";
import { lessonCatalog } from "@/lib/lesson-comparison";
import { LessonHeading } from "@/components/module/LessonHeading";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ModulePage({ params }: PageProps) {
  const user = await requireAuthPageUser();
  const { id } = await params;
  const moduleId = Number(id);

  if (!Number.isSafeInteger(moduleId) || moduleId <= 0 || moduleId > 2147483647) {
    notFound();
  }

  const stateKey = readingKey(user.id, moduleId);
  const [learningModule, savedRows] = await Promise.all([
    getModuleDetails(moduleId, user.id),
    prisma.appSetting.findMany({
      where: { OR: [{ key: { startsWith: personalPrefix(user.id) + moduleId + ":" } }, { key: stateKey }] },
      select: { key: true, value: true }
    })
  ]);

  if (!learningModule) {
    notFound();
  }

  const { saved } = dashboardPreferences(savedRows, new Map([[moduleId, learningModule]]), user.id);
  const blocks = getReadingBlocks(learningModule.contentBlocks);
  // Use the original catalog in this lesson or its published companion.
  // A comparison never replaces a block or contributes to reading progress.
  const ownCatalog = lessonCatalog(moduleId, blocks);
  // Prepare the next link with the lesson. Rendering it after the save should
  // not depend on a second page request completing successfully.
  const [related, nextLesson] = await Promise.all([
    blocks.length && ownCatalog.models.length < 2 ? companionCatalog(learningModule.categoryId, moduleId) : null,
    blocks.length && !quizzesEnabled ? getNextReadingLesson(learningModule.category.brandId, moduleId, user.id) : null
  ]);
  const catalog = related ?? ownCatalog;
  const { models, catalogId } = catalog;
  const progress = learningModule.progresses[0];
  const progressPct = progress?.progressPct ?? 0;
  const version = learningModule.updatedAt.toISOString();
  const state = readState(savedRows.find(row => row.key === stateKey)?.value, version, blocks.length);
  const place = resumePlace(state, progressPct);
  const topic = place ? getModuleBlockAnchor(moduleId, place.topic - 1) : undefined;
  const block = place && blocks[place.topic - 1];
  const resumeTarget = topic && place?.product && block?.type === "productCatalog" && block.products[place.product - 1]
    ? getProductAnchor(topic, place.product - 1) : topic;
  const hasQuiz = quizzesEnabled && learningModule.questions.length > 0;
  const lastAttempt = quizzesEnabled ? learningModule.attempts[0] : null;
  const progressStatusLabel = getProgressStatusLabel(progress?.status ?? "NOT_STARTED", progressPct);
  const { category, title } = learningModule;
  const hasHotspots = category.brand.name === "Apple" && ["iPhone", "AirPods", "Apple Watch"].includes(category.name);
  const gallery = !hasHotspots && models.length >= 2;

  return (
    <PortalShell user={user} showScrollToTop={false}>
      <nav aria-label="Хлібні крихти" className="breadcrumb">
        <Link href="/brands" className="breadcrumb-link">Бренди</Link>
        <ChevronRight className="breadcrumb-sep size-3.5" aria-hidden="true" />
        <Link href={`/brands/${learningModule.category.brand.slug}`} className="breadcrumb-link">
          {learningModule.category.brand.name}
        </Link>
        <ChevronRight className="breadcrumb-sep size-3.5" aria-hidden="true" />
        <Link href={`/brands/${learningModule.category.brand.slug}/${learningModule.category.slug}`} className="breadcrumb-link">
          {learningModule.category.name}
        </Link>
      </nav>
      <SavedProvider initial={saved} lesson={{ moduleId, lesson: title, brand: category.brand.name }}>
        <ModuleViewer
          key={learningModule.id}
          readerId={String(user.id)}
          version={version}
          serverSeen={seenAtProgress(state, progressPct) ?? undefined}
          resumeTarget={resumeTarget}
          moduleId={learningModule.id}
          withPhotoNotes={category.brand.slug === "pineapple-academy"}
          blocks={blocks}
          initialProgressPct={progressPct}
          hasQuiz={hasQuiz}
          nextLesson={nextLesson && {
            id: nextLesson.id,
            title: nextLesson.title,
            minutes: nextLesson.durationMin,
            progress: nextLesson.progresses[0]?.progressPct ?? 0,
            artwork: <ModuleArtwork brand={learningModule.category.brand.name} category={nextLesson.category.name} title={nextLesson.title} />
          }}
          hero={{
            initialStatus: progressStatusLabel,
            catalog: models.length >= 2 ? { models, catalogId } : undefined,
            completed: progress?.status === "COMPLETED",
            details: <LessonHeading title={title} description={learningModule.description} duration={learningModule.durationMin}
              topics={blocks.length} questions={hasQuiz ? learningModule.questions.length : 0} moduleId={moduleId} catalog={catalog} />,
            artwork: gallery ? null : (
              <ModuleArtwork brand={learningModule.category.brand.name} category={learningModule.category.name} title={learningModule.title} featured />
            ),
            result: lastAttempt && (
              <p className="mt-3 text-sm text-slate-500">
                {lastAttempt.passed ? "Тест складено" : "Тест ще не складено"} · Останній результат <strong>{lastAttempt.score}%</strong>
              </p>
            )
          }}
        />
      </SavedProvider>
    </PortalShell>
  );
}
