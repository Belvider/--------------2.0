"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown, Expand } from "lucide-react";
import { compareModels, type LessonModel } from "@/lib/lesson-comparison";
import { CatalogPhoto } from "./CatalogPhoto";
import styles from "./LessonComparison.module.css";

type Props = {
  models: LessonModel[];
  moduleId: number;
  catalogId: number;
  pair: [number, number];
  onChange: (pair: [number, number]) => void;
};

export function LessonComparison({ models, catalogId, moduleId, pair, onChange }: Props) {
  const [differences, setDifferences] = useState(false);
  const [left, right] = pair.map(index => models[index]);
  if (!left || !right) return null;
  const all = compareModels(left, right);
  const visible = all.filter(row => !differences || (row.left && row.right && row.left !== row.right));

  function renderRows(rows: typeof all) {
    return <dl className={styles.specs}>
      {rows.map(row => <div key={row.label} className={styles.row}
        data-different={row.left && row.right && row.left !== row.right || undefined}>
        <dt>{row.label}</dt>
        {[row.left, row.right].map((value, side) => <dd key={side}>
          <span className="sr-only">{models[pair[side]].title} — </span>
          {value || <span className={styles.missing}>Не вказано в картці</span>}
        </dd>)}
      </div>)}
    </dl>;
  }

  return (
    <section id="compare-models" data-lesson-extra="" className={styles.comparison}
      aria-labelledby="comparison-title" tabIndex={-1}>
      <header className={styles.header}>
        <h2 id="comparison-title">Що відрізняє моделі?</h2>
        {!!all.length && <button className={`focus-ring ${styles.toggle}`} type="button" role="switch"
          aria-checked={differences} onClick={() => setDifferences(!differences)}>
          Лише відмінності <span aria-hidden="true" />
        </button>}
      </header>
      <div className={styles.stage}>
        {pair.map((index, side) => {
          const model = models[index];
          return <div key={side} className={styles.column}>
            <button data-photo-preview="" className={`focus-ring ${styles.picture}`} type="button"
              aria-label={`Збільшити фото — ${model.title}`} aria-haspopup="dialog">
              <span className={styles.photo} key={model.anchor}>
                <CatalogPhoto src={model.image} alt={model.title} />
              </span>
              <Expand size={16} aria-hidden="true" />
            </button>
            <div className={styles.selector} data-selectable={models.length > 2 || undefined}>
              <span>{model.title}</span>
              {models.length > 2 && <>
                <ChevronDown size={17} aria-hidden="true" />
                <select aria-label={side ? "Друга модель" : "Перша модель"} value={index}
                  onChange={event => {
                    const next = Number(event.target.value);
                    onChange(side ? [pair[0], next] : [next, pair[1]]);
                  }}>
                  {models.map((option, i) =>
                    <option disabled={i === pair[1 - side]} key={option.anchor} value={i}>{option.title}</option>)}
                </select>
              </>}
            </div>
            <a className="focus-ring" href={`${catalogId === moduleId ? "" : "/module/" + catalogId}#${model.anchor}`}
              aria-label={`Повний опис — ${model.title}`}>Повний опис <ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>;
        })}
      </div>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {left.title} і {right.title}. Показано характеристик — {visible.length}.
      </div>
      {renderRows(visible)}
      {!visible.length && <p className={styles.note}>
        {all.length ? "У спільних характеристиках відмінностей немає." : "Перегляньте повні описи в каталозі."}
      </p>}
    </section>
  );
}
