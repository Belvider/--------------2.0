"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import type { ResumePlace } from "@/lib/reading-state";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import styles from "./ReadingQueue.module.css";

export type ReadingEntry = {
  id: number; title: string; category: string; brand: string;
  progressPct: number; remaining: number;
  place: ResumePlace | null;
};

export function ReadingQueue({ items }: { items: ReadingEntry[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filter = items.length > 4 ? query.toLowerCase().trim() : "";
  const results = items.filter(item => [item.brand, item.category, item.title, item.place?.productName].join(" ").toLowerCase().includes(filter));
  return <>
    <button type="button" className={`focus-ring ${styles.trigger}`} aria-haspopup="dialog"
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
      У процесі · {items.length} <ChevronRight size={14} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="reading-queue-heading"
      onClose={() => { setOpen(false); setQuery(""); }}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.content}>
        <div className={styles.heading}>
          <h2 id="reading-queue-heading">Розпочаті уроки</h2>
          <button type="button" className="focus-ring" aria-label="Закрити розпочаті уроки"
            onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
        </div>
        {items.length > 4 && <label className={styles.search}>
          <Search size={17} aria-hidden="true" />
          <input type="search" placeholder="Урок, бренд або модель" aria-label="Пошук серед розпочатих уроків"
            value={query} onChange={e => setQuery(e.target.value)} />
        </label>}
        <div className={styles.list}>
          {open && results.map(entry => <Link key={entry.id} prefetch={false}
            href={("/module/" + entry.id + "#resume") as Route}
            className={`focus-ring ${styles.lesson}`} onClick={() => dialog.current?.close()}>
            <div className={styles.art}>
              <ModuleArtwork brand={entry.brand} category={entry.category} title={entry.title} />
            </div>
            <div className={styles.text}>
              <span>{entry.brand} · Ще ≈ {entry.remaining} хв</span>
              <h3>{entry.title}</h3>
              {entry.place && <span>Тема {entry.place.topic} із {entry.place.count}
                {entry.place.productName && " · " + entry.place.productName}</span>}
              <div className={styles.progress}>
                <span aria-hidden="true"><i style={{ width: entry.progressPct + "%" }} /></span>
                <b>{entry.progressPct}%</b>
              </div>
            </div>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>)}
          {!results.length && <p role="status">Збігів немає. Спробуйте іншу назву.</p>}
        </div>
      </div>
    </dialog>
  </>;
}
