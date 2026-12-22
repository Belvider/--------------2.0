import { LessonDetails } from "@/components/module/LessonDetails";
import { getLearningGuideAnchor, type LearningGuide } from "@/lib/learning-guide";
import { LearningSourceLinks } from "@/components/module/LearningSourceLinks";

const targetProps = (anchor: string) => ({ id: anchor, "data-material-anchor": anchor, tabIndex: -1 });

export function LearningComparisons({ guide, moduleId }: { guide: LearningGuide; moduleId: number }) {
  if (!guide.comparisons?.length) return null;

  return <>{guide.comparisons.map(comparison => {
    const anchor = getLearningGuideAnchor(moduleId, "comparison", comparison.id);
    const sources = guide.sources.filter(source => comparison.sourceIds.includes(source.id));
    return <LessonDetails key={comparison.id} {...targetProps(anchor)} className="min-w-0 rounded-xl border border-white/[0.08] px-4 sm:px-6"
      label={`Порівняння · ${comparison.title}`} summaryClassName="py-4 text-base font-semibold text-slate-200">
      <div className="min-w-0 space-y-6 pb-6 pt-1">
        <p {...targetProps(`${anchor}-question`)} className="text-base leading-7 text-slate-300">{comparison.question}</p>
        <div className="grid min-w-0 grid-cols-2 gap-4 sm:gap-7 border-b border-white/[0.08] pb-2">
          {[comparison.left, comparison.right].map((model, index) => <a key={`${model.anchor}-${index}`} href={`#${model.anchor}`}
            className="focus-ring flex min-h-9 min-w-0 items-center rounded text-sm font-semibold leading-6 text-teal-300 underline decoration-teal-300/30 underline-offset-4 [overflow-wrap:anywhere] hover:text-teal-100">
            {model.title}
          </a>)}
        </div>
        <dl className="min-w-0 space-y-5">
          {comparison.rows.map(row => <div key={row.id} {...targetProps(`${anchor}-row-${row.id}`)} className="min-w-0">
            <dt className="mb-2 text-sm font-medium leading-6 text-slate-400">{row.label}</dt>
            <dd className="grid min-w-0 grid-cols-2 gap-4 sm:gap-7 text-base leading-7 text-slate-200">
              <div className="min-w-0 [overflow-wrap:anywhere]"><span className="sr-only">{comparison.left.title}: </span>{row.left}</div>
              <div className="min-w-0 border-l border-white/[0.08] pl-4 sm:pl-7 [overflow-wrap:anywhere]"><span className="sr-only">{comparison.right.title}: </span>{row.right}</div>
            </dd>
          </div>)}
        </dl>
        <div className="border-t border-white/[0.08] pt-3">
          <h3 className="text-sm font-semibold leading-6 text-slate-200">Як пояснити вибір</h3>
          <p {...targetProps(`${anchor}-takeaway`)} className="mt-1 text-base leading-7 text-slate-300">{comparison.takeaway}</p>
        </div>
        {!!sources.length && <LessonDetails className="border-t border-white/[0.06] pt-1"
          label="Джерела порівняння" summaryClassName="py-2 text-sm text-slate-400">
          <LearningSourceLinks sources={sources} />
        </LessonDetails>}
      </div>
    </LessonDetails>;
  })}</>;
}
