"use client";

import { useEffect, useState } from "react";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { ModuleViewer } from "@/components/module/ModuleViewer";
import { getReadingBlocks } from "@/lib/module-content";
import { lessonCatalog } from "@/lib/lesson-comparison";
import { previewBlocks, type LessonDraft } from "@/lib/lesson-draft";
import { LessonHeading } from "@/components/module/LessonHeading";

export function LessonPreview({ related }: { related: ReturnType<typeof lessonCatalog> | null }) {
  const [draft, setDraft] = useState<LessonDraft | null>(null);
  useEffect(() => {
    if (window.parent === window) return;
    function receive(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== "preview:draft") return;
      const next: LessonDraft = event.data.draft;
      setDraft({ ...next, blocks: previewBlocks(getReadingBlocks(next.blocks)) });
    }
    function close(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open], [role=dialog], details[open] nav")) {
        window.parent.postMessage("preview:close", location.origin);
      }
    }
    window.addEventListener("message", receive);
    window.addEventListener("keydown", close);
    window.parent.postMessage("preview:ready", location.origin);
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("keydown", close);
    };
  }, []);
  if (!draft) return <p className="p-6 text-center">Відкрийте перегляд із редактора уроку.</p>;

  const { moduleId, blocks, title, category, brand } = draft;
  const own = lessonCatalog(moduleId, blocks);
  const catalog = own.models.length < 2 && related ? related : own;
  const { models, catalogId } = catalog;
  const gallery = models.length >= 2 && !(brand === "Apple" && ["iPhone", "AirPods", "Apple Watch"].includes(category));
  return <div className="portal-workspace">
    <main className="portal-main" onClickCapture={event => {
      const link = event.target instanceof Element && event.target.closest("a");
      if (link && !link.getAttribute("href")?.startsWith("#") && link.target !== "_blank") event.preventDefault();
    }}>
      <ModuleViewer preview moduleId={moduleId} blocks={blocks} withPhotoNotes={draft.academy} initialProgressPct={0}
        hasQuiz={false} hero={{
          initialStatus: "Перегляд", completed: false, result: null,
          catalog: models.length >= 2 ? { models, catalogId } : undefined,
          details: <LessonHeading title={title} description={draft.description} duration={draft.duration}
            topics={blocks.length} moduleId={moduleId} catalog={catalog} />,
          artwork: gallery ? null : <ModuleArtwork brand={brand} category={category} title={title} featured />
        }} />
    </main>
  </div>;
}
