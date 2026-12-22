"use client";

import { ReadingQueue, type ReadingEntry } from "@/components/home/ReadingQueue";
import { useState } from "react";
import { ArrowUpRight, Flame } from "lucide-react";
import Link from "next/link";
import styles from "./ActivityRings.module.css";

type Metrics = {
  viewed: number; total: number; complete: number; queue: ReadingEntry[]; minutes: number;
  streak: number; days: { modulesCount: number }[]; hasBrands: boolean;
  week: { lessons: number; minutes: number }; month: { lessons: number; minutes: number };
};

export function ActivityRings({ viewed, total, complete, queue, minutes, streak, days, week, month, hasBrands }: Metrics) {
  const [period, setPeriod] = useState(7);
  const active = days.slice(-period).filter(day => day.modulesCount > 0).length;
  const stats = period === 7 ? week : month;
  const rings = [
    { value: viewed, start: "#16b99a", end: "#8fffd3" },
    { value: total ? complete / total * 100 : 0, start: "#e34378", end: "#ff93b2" },
    { value: active / period * 100, start: "#4298ec", end: "#88e7ff" }
  ];
  const dayWord = new Intl.PluralRules("uk").select(streak);
  return <article className={styles.card} aria-label="Ваш прогрес" data-rings="">
    <header>
      <h2>Ваш прогрес</h2>
      <div className={styles.switcher} role="group" aria-label="Період активності">
        {[7, 30].map(n => <button type="button" key={n} aria-pressed={period === n} onClick={() => setPeriod(n)}
          className="focus-ring">{n} днів</button>)}
      </div>
    </header>
    <div className={styles.summary}>
      <div className={styles.rings} role="progressbar" aria-label="Переглянуто матеріалів каталогу" aria-valuenow={viewed} aria-valuemin={0} aria-valuemax={100}>
        <svg viewBox="0 0 180 180" aria-hidden="true">
          {rings.map(({ value, start, end }, i) => <g key={i}>
            <defs><linearGradient id={"activity-" + i} x1="0" y1="0" x2=".95" y2=".7">
              <stop stopColor={start}/><stop offset="1" stopColor={end}/>
            </linearGradient></defs>
            <circle cx="90" cy="90" r={82 - 15 * i} stroke={end} opacity=".14" />
            <circle cx="90" cy="90" r={82 - 15 * i} stroke={"url(#activity-" + i + ")"} strokeLinecap="round"
              className={styles.arc} pathLength="100" strokeDasharray="100" strokeDashoffset={100 - value} opacity={value ? 1 : 0} />
          </g>)}
        </svg>
        <strong>{viewed.toLocaleString("uk-UA")}<span>%</span></strong>
      </div>
      <dl className={styles.totals}>
        <div><dt>Переглянуто</dt><dd title="Орієнтовна тривалість опрацьованих матеріалів">≈ {minutes} хв</dd></div>
        <div><dt>Завершено</dt><dd>{complete}<small> / {total}</small></dd></div>
        <div><dt>Активні дні</dt><dd>{active}<small> / {period}</small></dd></div>
      </dl>
    </div>
    <div className={styles.period}>
      <div className={styles.caption}>
        <p>За {period} днів</p>
        {queue.length > 0 && <ReadingQueue items={queue} />}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <strong key={period}>Завершено уроків · {stats.lessons}</strong>
        <p>Орієнтовна тривалість завершених уроків · {stats.minutes} хв</p>
      </div>
    </div>
    <footer>
      <span><Flame size={17} aria-hidden="true"/>{streak} {dayWord === "one" ? "день" : dayWord === "few" ? "дні" : "днів"} поспіль</span>
      {hasBrands ? <a href="#learning-directions" className="focus-ring">За брендами <ArrowUpRight size={15} /></a>
        : <Link className="focus-ring" href="/profile">Профіль <ArrowUpRight size={15} /></Link>}
    </footer>
  </article>;
}
