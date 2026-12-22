import { ArrowDownRight, BookOpenCheck, Clock3, Layers3 } from "lucide-react";
import { getModuleBlockAnchor } from "@/lib/content-anchors";
import type { lessonCatalog } from "@/lib/lesson-comparison";
import styles from "./ModuleViewer.module.css";

type HeadingProps = {
  title: string;
  description: string;
  duration: number;
  topics: number;
  questions?: number;
  moduleId: number;
  catalog: ReturnType<typeof lessonCatalog>;
};

export function LessonHeading({ title, description, duration, topics, questions, moduleId, catalog }: HeadingProps) {
  const split = title.indexOf(": ");
  const topicForm = new Intl.PluralRules("uk").select(topics);
  const { catalogId, firstCatalog, productCount } = catalog;
  const catalogHref = firstCatalog < 0 ? undefined
    : `${catalogId === moduleId ? "" : "/module/" + catalogId}#${getModuleBlockAnchor(catalogId, firstCatalog)}`;

  return <>
    <div className={styles.lessonMeta}>
      <span><Clock3 size={15} aria-hidden="true" />{duration} хв</span>
      <span><Layers3 size={15} aria-hidden="true" />{topics} {topicForm === "one" ? "тема" : topicForm === "few" ? "теми" : "тем"}</span>
      {catalogHref && <a className={`focus-ring ${styles.allModels}`} href={catalogHref}>
        Усі моделі · {productCount} <ArrowDownRight size={16} aria-hidden="true" />
      </a>}
      {!!questions && <span><BookOpenCheck size={15} aria-hidden="true" />Запитань у тесті {questions}</span>}
    </div>
    <h1 className="portal-page-title" data-long={title.length > 54 || undefined}>
      {split > 0 && split <= 32 && split + 2 < title.length
        ? <>{title.slice(0, split)}<span className="sr-only">: </span><span className={styles.titleLine}>{title.slice(split + 2)}</span></>
        : title}
    </h1>
    {description && <p className="portal-subtitle">{description}</p>}
  </>;
}
