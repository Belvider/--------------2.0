"use client";

import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { watchLearningUpdates } from "@/lib/learning-updates";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, BookOpenCheck, Check, ChevronDown, ChevronRight, Clock3, Crown, Flame, Sparkles, X } from "lucide-react";
import { DirectionArtwork, ModuleArtwork } from "@/components/home/ModuleArtwork";
import type { ProfileInsights } from "@/lib/profile-insights";
import styles from "./ProfileJourney.module.css";

type Detail = { title: string; ids: number[]; slug?: string; count?: number };
const dates = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long", timeZone: "Europe/Kyiv" });
const label = (day: string) => dates.format(new Date(day + "T12:00:00Z"));
const icons = [Sparkles, Flame, BookOpenCheck, Crown];
const filters = ["Усі", "У процесі", "Завершені", "Не розпочато"];

export function ProfileJourney({ data, own, duration, children, awards, showSummary }: {
  data: ProfileInsights; own: boolean; duration: string; children: ReactNode; awards?: ReactNode; showSummary: boolean
}) {
  const router = useRouter();
  useEffect(() => {
    if (own) return watchLearningUpdates(() => router.refresh());
  }, [own, router]);
  const [period, setPeriod] = useState(7);
  const [filter, setFilter] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { lessons, brands, viewed, complete, started, milestones, month, streak, longest } = data;
  const days = month.slice(-period);
  const active = days.filter(day => day.count > 0).length;
  const highest = Math.max(1, ...days.map(day => day.count));
  const current = days.find(day => day.day === preview) ?? days.at(-1)!;
  const filtered = brands.filter(brand => !filter || (filter === 1 ? brand.pct > 0 && brand.pct < 100 : filter === 2 ? brand.pct === 100 : !brand.pct));
  const earned = milestones.filter(item => item.value >= item.goal).length;
  const lessonById = new Map(lessons.map(item => [item.id, item]));
  function show(value: Detail) {
    setDetail(value);
    dialog.current?.showModal();
  }
  return <>
    <nav className={styles.shortcuts} aria-label="Розділи профілю">
      <a className="focus-ring" href="#progress">Статистика</a>
      <a className="focus-ring" href="#milestones">Досягнення</a>
      {!!brands.length && <a className="focus-ring" href="#knowledge">Карта знань</a>}
      <a className="focus-ring" href="#profile-history">Історія</a>
    </nav>
    <section id="progress" className={styles.stats} data-summary={showSummary} aria-label="Особиста статистика">
      {showSummary && <article className={`${styles.tile} ${styles.summary}`}>
        <div className={styles.top}><h2>Прогрес навчання</h2>
          <a href="#knowledge" className={`focus-ring ${styles.round}`} aria-label="Перейти до карти знань" hidden={!brands.length}><ArrowUpRight size={18}/></a>
        </div>
        <div className={styles.numbers}>
          <div className={styles.orbit} role="progressbar" aria-label="Переглянуто матеріалів каталогу" aria-valuemin={0} aria-valuemax={100} aria-valuenow={viewed}>
            <svg viewBox="0 0 212 212" aria-hidden="true">
              <defs><linearGradient id="profile-mint" x1="0" y1="0" x2=".85" y2=".7"><stop stopColor="#29acc8"/><stop offset="1" stopColor="#88ffcb"/></linearGradient></defs>
              <circle cx="106" cy="106" r="101" strokeWidth="5" strokeDasharray="1 3" pathLength="400" stroke="#a2ffe44a"/>
              <circle cx="106" cy="106" r="87" strokeWidth="15" stroke="#6affd61f"/>
              <circle cx="106" cy="106" r="87" strokeWidth="15" strokeLinecap="round" pathLength="100" strokeDasharray="100"
                strokeDashoffset={100 - viewed} stroke="url(#profile-mint)" opacity={viewed ? 1 : 0} className={styles.arc}/>
            </svg>
            <strong>{viewed.toLocaleString("uk-UA")}<small>%</small></strong><span>переглянуто</span>
          </div>
          <dl className={styles.totals}>
            <div><dt>Завершено</dt><dd>{complete} <small>із {lessons.length}</small></dd></div>
            <div><dt>У процесі</dt><dd>{started}</dd></div>
            <div><dt>Не розпочато</dt><dd>{lessons.length - complete - started}</dd></div>
          </dl>
        </div>
        <div className={styles.foot}><Clock3 size={16} aria-hidden="true" />Орієнтовний обсяг <b>{duration}</b></div>
      </article>}
      <article className={`${styles.tile} ${styles.activity}`}>
        <div className={styles.top}><h2>Ритм навчання</h2>
          <div className={styles.switcher} role="group" aria-label="Період активності">{[7,30].map(n => <button type="button" key={n} className="focus-ring" aria-pressed={n === period} onClick={() => { setPeriod(n); setPreview(null); }}>{n} днів</button>)}</div>
        </div>
        <div className={styles.dayCount}><strong>{active} <small>/ {period}</small></strong> активних днів</div>
        <div className={styles.chart} data-month={period === 30} onMouseLeave={() => setPreview(null)} onBlur={() => setPreview(null)}>
          {days.map(day => <button key={day.day} type="button" className="focus-ring" data-active={day.count > 0} data-current={day.day === current.day}
            aria-label={label(day.day) + " · Модулів за день " + day.count} aria-haspopup="dialog"
            onMouseEnter={() => setPreview(day.day)} onFocus={() => setPreview(day.day)}
            onClick={() => show({ title: label(day.day), ids: day.ids, count: day.count })}>
            <span style={{ height: day.count ? day.count / highest * 100 + "%" : "3px" }}/>
            {period === 7 && <small>{["Нд","Пн","Вт","Ср","Чт","Пт","Сб"][new Date(day.day).getUTCDay()]}</small>}
          </button>)}
        </div>
        <div className={styles.readout} aria-live="polite"><span>{label(current.day)}</span><span>Модулів за день · {current.count}</span></div>
        <div className={styles.foot}><Flame size={18} aria-hidden="true"/><span>Днів поспіль <b>{streak}</b></span><span>Рекорд <b>{longest}</b></span></div>
      </article>
    </section>

    {children}

    <section id="milestones" className={styles.section} aria-labelledby="milestone-title">
      <div className={styles.top}><h2 id="milestone-title">Досягнення</h2><span>Отримано {earned} із {milestones.length}</span></div>
      <div className={styles.medals}>{milestones.map((item, i) => {
        const Icon = icons[i];
        const done = item.value >= item.goal;
        return <article className={styles.medal} key={item.title} data-earned={done}
          style={{ "--metal": ["99 235 207","255 163 101","137 185 255","255 211 109"][i] } as CSSProperties}>
          <div className={styles.coin}><Icon size={30} strokeWidth={1.75} aria-hidden="true" /></div>
          <h3>{item.title}</h3>
          <p>{done ? item.note : item.condition}</p>
          {done ? <strong><Check size={14} />Отримано</strong> :
            <div className={styles.meter}><span><i style={{ width: item.value / item.goal * 100 + "%" }}/></span>
              {item.goal === 100 ? item.value.toLocaleString("uk-UA") + "%" : item.value + " / " + item.goal}</div>}
        </article>;
      })}</div>
      {awards}
    </section>

    {!!brands.length && <section id="knowledge" className={styles.section} aria-labelledby="knowledge-title">
      <div className={styles.top}><h2 id="knowledge-title">Карта знань</h2>
        <div className={styles.switcher} role="group" aria-label="Стан напрямів">{filters.map((name, i) =>
          <button type="button" key={name} className="focus-ring" aria-pressed={filter === i} onClick={() => { setFilter(i); setExpanded(false); }}>{name}</button>)}</div>
      </div>
      <div className={styles.map}>
        {filtered.slice(0, expanded ? undefined : 6).map(brand =>
          <button key={brand.slug} type="button" className={`focus-ring ${styles.brand}`} aria-haspopup="dialog"
            onClick={() => show({ title: brand.name, ids: brand.ids, slug: brand.slug })}>
            <div className={styles.brandArt}><DirectionArtwork brand={brand.name}/></div>
            <div className={styles.brandBody}><h3>{brand.name} <ChevronRight size={17} /></h3>
              <div className={styles.brandProgress}><i style={{ width: brand.pct + "%" }}/></div>
              <div className={styles.brandText}>Завершено {brand.completed} із {brand.ids.length}<strong>{brand.pct.toLocaleString("uk-UA")}%</strong></div>
            </div>
          </button>)}
      </div>
      {!filtered.length && <p className={styles.message}>У цій групі поки немає напрямів.</p>}
      {filtered.length > 6 && <button type="button" className={`focus-ring ${styles.expand}`} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Згорнути карту" : "Усі напрями · " + filtered.length}<ChevronDown size={16}/></button>}
    </section>}

    <dialog className={styles.dialog} ref={dialog} aria-labelledby="lessons-heading" onClose={() => setDetail(null)}
      onClick={e => { if (e.currentTarget === e.target) dialog.current?.close(); }}>
      <div className={styles.dialogBody}>
        <div className={styles.top}>
          <div><p className={styles.kicker}>{detail?.slug ? "Карта знань" : "Активність за день"}</p><h2 id="lessons-heading">{detail?.title}</h2></div>
          <button type="button" aria-label="Закрити список уроків" className={`focus-ring ${styles.round}`} onClick={() => dialog.current?.close()}><X size={18}/></button>
        </div>
        <div className={styles.lessons} key={detail?.title}>
          {detail?.count && detail.count > detail.ids.length && detail.ids.length > 0
            ? <p className={styles.message}>Доступно уроків · {detail.ids.length} із {detail.count}</p> : null}
          {detail?.ids.map(id => {
            const item = lessonById.get(id);
            if (!item) return null;
            const resume = own && item.started && !item.complete;
            return <Link className={`focus-ring ${styles.lesson}`} key={id} prefetch={false} href={("/module/" + id + (resume ? "#resume" : "")) as Route} onClick={() => dialog.current?.close()}>
              <ModuleArtwork brand={item.brand} category={item.category} title={item.title} />
              <div><h3>{item.title}</h3><p>{item.minutes} хв · {item.complete ? "Завершено" : resume ? "Продовжити" : item.started ? "У процесі" : "Не розпочато"}</p></div>
              <strong>{item.pct}%</strong>
            </Link>;
          })}
          {detail && !detail.ids.length && <p className={styles.message}>{detail.count ? "Матеріали цього дня більше не опубліковані." : "За цей день активності немає."}</p>}
        </div>
      </div>
    </dialog>
  </>;
}
