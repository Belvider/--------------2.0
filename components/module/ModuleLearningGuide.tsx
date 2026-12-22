"use client";

import { quizzesEnabled } from "@/lib/lesson-mode";
import { LessonDetails } from "@/components/module/LessonDetails";
import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { getLearningGuideAnchor, type LearningGuide } from "@/lib/learning-guide";
import { getVideoSource } from "@/lib/video-source";
import { LearningComparisons } from "@/components/module/LearningComparisons";
import { LearningSourceLinks as SourceLinks } from "@/components/module/LearningSourceLinks";

const reviewedDate = (value: string) => value.split("-").reverse().join(".");
const targetProps = (anchor: string) => ({ id: anchor, "data-material-anchor": anchor, tabIndex: -1 });
const summaryClass = "py-3 text-base font-semibold text-slate-200";

export function LearningSourceReferences({ guide, anchor }: { guide?: LearningGuide | null; anchor: string }) {
  const sources = guide?.sources.filter(source => source.anchors.includes(anchor)) ?? [];
  if (!guide || !sources.length) return null;
  return <LessonDetails className="mt-4 border-t border-white/[0.06] pt-1"
    label={<>Офіційні джерела <span className="ml-1 text-slate-500">· {reviewedDate(guide.reviewedAt)}</span></>}
    summaryClassName="py-2 text-xs text-slate-400">
    <SourceLinks sources={sources} />
  </LessonDetails>;
}

type GuideProps = { guide: LearningGuide; moduleId: number };

export function LearningGuideLinks({ guide, moduleId }: GuideProps) {
  return <ul>
    <li><a className="focus-ring" href={`#${getLearningGuideAnchor(moduleId, "overview")}`}>{quizzesEnabled ? "Самоперевірка" : "Навички, маршрут і довідник"}</a></li>
    {guide.video && <li><a className="focus-ring" href={`#${getLearningGuideAnchor(moduleId, "video")}`}>Відео та конспект</a></li>}
    {guide.comparisons?.map(item => <li key={item.id}>
      <a className="focus-ring" href={`#${getLearningGuideAnchor(moduleId, "comparison", item.id)}`}>{item.title}</a>
    </li>)}
    {!!guide.practice.length && <li><a className="focus-ring" href={`#${getLearningGuideAnchor(moduleId, "practice", guide.practice[0].id)}`}>Практика консультації</a></li>}
    <li><a className="focus-ring" href={`#${getLearningGuideAnchor(moduleId, "sources")}`}>Джерела</a></li>
  </ul>;
}

export function LearningGuideOverview({ guide, moduleId }: GuideProps) {
  const anchor = getLearningGuideAnchor(moduleId, "overview");
  return <section {...targetProps(anchor)} className="mt-[var(--reader-gap)] min-w-0 border-t border-white/10 pt-[var(--reader-gap)]">
    <h2 className="text-2xl font-semibold text-white sm:text-3xl">{quizzesEnabled ? "Перевірте, чи можете ви" : "Навички після уроку"}</h2>
    <ul className="mt-6 list-disc space-y-4 pl-6 text-slate-300 marker:text-teal-400">
      {guide.objectives.map((item, index) => <li key={item} {...targetProps(`${anchor}-objective-${index + 1}`)}>{item}</li>)}
    </ul>
    <p {...targetProps(`${anchor}-prerequisites`)} className="mt-6 text-base leading-7 text-slate-300">{guide.prerequisites}</p>
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {([["Навчальний маршрут", guide.route], ["Швидкий довідник", guide.reference]] as const).map(([title, links]) =>
        links.length > 0 && <nav key={title} aria-label={title} className="min-w-0">
          <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
          <ol>{links.map(({ anchor: target, title: label }, index) => (
            <li key={`${target}-${index}`}>
              <a className="focus-ring flex min-h-11 items-center gap-2 rounded py-2 text-base leading-6 text-teal-300 hover:underline" href={`#${target}`}>
                <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                <ArrowUpRight aria-hidden="true" size={15} className="shrink-0" />
              </a>
            </li>
          ))}</ol>
        </nav>
      )}
    </div>
  </section>;
}

export function LearningGuideResources({ guide, moduleId }: { guide: LearningGuide; moduleId: number }) {
  const [videoStarted, setVideoStarted] = useState(false);
  const video = guide.video ? getVideoSource(guide.video.url) : null;
  return <section className="mt-10 min-w-0 space-y-5 border-t border-white/[0.08] pt-5" aria-label="Демонстрації, практика та джерела">
    {guide.video && <LessonDetails {...targetProps(getLearningGuideAnchor(moduleId, "video"))} className="min-w-0 border-b border-white/[0.08] pb-2"
      label={`Відео · ${guide.video.title}`} summaryClassName={summaryClass}>
      <div className="min-w-0 space-y-4 pb-4 pt-1">
        <p className="text-xs text-slate-400">Автор: {guide.video.author}</p>
        {video && (videoStarted ? <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
          {video.kind === "iframe" ? <iframe src={video.url} title={guide.video.title} loading="lazy" className="aspect-video w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            : <video src={video.url} controls preload="metadata" className="aspect-video w-full" aria-label={guide.video.title}>Ваш браузер не підтримує відтворення відео.</video>}
        </div> : <button type="button" onClick={() => setVideoStarted(true)} className="focus-ring flex min-h-24 w-full items-center justify-center gap-2 rounded-xl border border-teal-400/20 bg-teal-400/[0.06] px-4 py-5 text-sm font-semibold text-teal-100">
          <Play className="size-4" aria-hidden="true" />Завантажити відео
        </button>)}
        <a href={guide.video.url} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm text-teal-300 underline decoration-teal-300/30 underline-offset-4">Відкрити оригінал відео<ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
        <div>
          <h3 className="text-lg font-semibold text-white">Короткий конспект</h3>
          <ul className="mt-3 list-disc space-y-3 pl-6 text-base leading-7 text-slate-300">{guide.video.summary.map((item, index) => {
            const anchor = `${getLearningGuideAnchor(moduleId, "video")}-note-${index + 1}`;
            return <li key={item} {...targetProps(anchor)}>{item}</li>;
          })}</ul>
        </div>
        {guide.video.exercise && <p {...targetProps(`${getLearningGuideAnchor(moduleId, "video")}-exercise`)} className="text-sm leading-6 text-slate-400"><strong className="font-semibold text-slate-200">Спробуйте пояснити клієнту: </strong>{guide.video.exercise}</p>}
      </div>
    </LessonDetails>}
    <LearningComparisons guide={guide} moduleId={moduleId} />
    {!!guide.practice.length && <h2 className="pt-7 text-2xl font-semibold text-white sm:text-3xl">Практика консультації</h2>}
    {guide.practice.map(item => <article key={item.id} {...targetProps(getLearningGuideAnchor(moduleId, "practice", item.id))} className="min-w-0">
      <h3 className="mb-4 text-xl font-semibold text-slate-100 sm:text-2xl">{item.title}</h3>
      <div className="space-y-5 pb-6">
        <p className="text-slate-300">{item.situation}</p>
        {!!item.questions?.length && <div>
          <h3 className="text-base font-semibold text-slate-400">Запитайте покупця</h3>
          <ul className="mt-3 list-disc space-y-3 pl-6 text-slate-300">{item.questions.map((question, index) => <li key={index} {...targetProps(`${getLearningGuideAnchor(moduleId, "practice", item.id)}-question-${index + 1}`)}>{question}</li>)}</ul>
        </div>}
        <p className="font-medium text-slate-200">{item.prompt}</p>
        <LessonDetails className="border-t border-white/[0.06] pt-1" label="Переглянути розбір"
          summaryClassName="py-3 text-base font-semibold text-teal-300">
          <p {...targetProps(`${getLearningGuideAnchor(moduleId, "practice", item.id)}-explanation`)} className="mt-1 text-slate-300">{item.explanation}</p>
          {item.demonstration && <p {...targetProps(`${getLearningGuideAnchor(moduleId, "practice", item.id)}-demonstration`)} className="mt-3 text-slate-300"><strong className="font-semibold text-slate-200">Що показати: </strong>{item.demonstration}</p>}
          {item.pitfall && <p {...targetProps(`${getLearningGuideAnchor(moduleId, "practice", item.id)}-pitfall`)} className="mt-3 text-slate-400"><strong className="font-semibold text-slate-300">Типова помилка: </strong>{item.pitfall}</p>}
          {!!item.sourceIds.length && <SourceLinks sources={guide.sources.filter(source => item.sourceIds.includes(source.id))} />}
        </LessonDetails>
      </div>
    </article>)}
    <LessonDetails {...targetProps(getLearningGuideAnchor(moduleId, "sources"))} className="min-w-0 border-b border-white/[0.08] pb-2"
      label={`Усі джерела теми · ${reviewedDate(guide.reviewedAt)}`} summaryClassName={summaryClass}>
      <div className="pb-4"><SourceLinks sources={guide.sources} /></div>
    </LessonDetails>
  </section>;
}
