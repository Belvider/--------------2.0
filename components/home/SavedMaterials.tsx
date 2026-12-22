"use client";

import Link from "next/link";
import type { Route } from "next";
import { Bookmark, BookmarkCheck, Search, X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { SavedItem, SavedLesson } from "@/lib/dashboard-preferences";
import { requestJson, getRequestError } from "@/lib/http-client";
import { learningUpdated } from "@/lib/learning-updates";

type Collection = {
  items: SavedLesson[];
  change: (item: SavedLesson, saved: boolean) => Promise<void>;
  pending: Set<string>;
  error: string;
};
const SavedContext = createContext<Collection | null>(null);
const idOf = (item: SavedItem) => item.moduleId + ":" + item.anchor;

function useCollection(initial: SavedLesson[]) {
  const [items, setItems] = useState(initial);
  useEffect(() => setItems(initial), [initial]);
  const [pending, setPending] = useState(new Set<string>());
  const [error, setError] = useState("");
  async function change(item: SavedLesson, saved: boolean) {
    const key = idOf(item);
    if (pending.has(key)) return;
    setPending(prev => new Set(prev).add(key));
    setError("");
    try {
      const { moduleId, anchor, title } = item;
      await requestJson("/api/saved", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: { moduleId, anchor, title }, saved })
      });
      setItems(prev => saved ? [item, ...prev.filter(row => idOf(row) !== key)] : prev.filter(row => idOf(row) !== key));
      learningUpdated();
    } catch (failure) {
      setError(getRequestError(failure));
    } finally {
      setPending(prev => { const next = new Set(prev); next.delete(key); return next; });
    }
  }
  return { items, pending, error, change };
}

const LessonContext = createContext<{ moduleId: number; lesson: string; brand: string } | null>(null);
export function SavedProvider({ initial, lesson, children }: {
  initial: SavedLesson[]; lesson?: { moduleId: number; lesson: string; brand: string }; children: ReactNode
}) {
  const collection = useCollection(initial);
  return <SavedContext.Provider value={collection}>
    <LessonContext.Provider value={lesson ?? null}>
      {children}
      {collection.error && <div role="alert" className="save-error">{collection.error}</div>}
    </LessonContext.Provider>
  </SavedContext.Provider>;
}

export function SaveButton({ title = "", anchor = "", compact = false, item }: {
  title?: string; anchor?: string; compact?: boolean; item?: SavedLesson
}) {
  const collection = useContext(SavedContext);
  const lesson = useContext(LessonContext);
  const target = item ?? (lesson && { ...lesson, anchor, title: title.trim().slice(0, 240) });
  if (!collection || !target) return null;
  const key = idOf(target);
  const saved = collection.items.some(row => idOf(row) === key);
  const label = saved ? "Прибрати з обраного" : "Додати до обраного";
  const Icon = saved ? BookmarkCheck : Bookmark;
  return <button type="button" className="focus-ring save-button" data-compact={compact} aria-pressed={saved}
    aria-label={label + (target.title ? " · " + target.title : "")} title={label} disabled={collection.pending.has(key)}
    onClick={() => collection.change(target, !saved)}>
    <Icon size={compact ? 15 : 17} aria-hidden="true" />
    {!compact && <span>{saved ? "В обраному" : "В обране"}</span>}
  </button>;
}

export function SavedMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const collection = useContext(SavedContext);
  const [query, setQuery] = useState("");
  if (!collection) return null;
  const { items } = collection;
  const results = items.filter(item => [item.lesson, item.title, item.brand].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  return <>
    <button className="focus-ring saved-menu" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <Bookmark size={16} aria-hidden="true" />Обране{items.length > 0 && <b>{items.length}</b>}
    </button>
    <dialog ref={dialog} className="saved-modal" aria-labelledby="saved-heading" onClose={() => setQuery("")}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><h2 id="saved-heading">Обране</h2>
          <button type="button" aria-label="Закрити обране" className="focus-ring" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </header>
        {!!items.length && <label><Search size={17} aria-hidden="true" /><input type="search" aria-label="Пошук в обраному"
          placeholder="Знайти в обраному" value={query} onChange={event => setQuery(event.target.value)} /></label>}
        {collection.error && <p role="alert">{collection.error}</p>}
        {results.map(item => <article key={idOf(item)}>
          <Link href={("/module/" + item.moduleId + (item.anchor ? "#" + item.anchor : "")) as Route}
            onClick={() => dialog.current?.close()} className="focus-ring">
            <small>{item.anchor ? item.lesson : item.brand + " · Урок"}</small>
            <strong>{item.title || item.lesson}</strong>
          </Link>
          <SaveButton item={item} compact />
        </article>)}
        {!items.length ? <div className="saved-empty">
          <Bookmark size={32} aria-hidden="true" /><h3>Збережіть те, що потрібно під рукою</h3>
          <p>Натисніть закладку біля уроку, теми або характеристики, щоб швидко знайти її під час консультації.</p>
          <Link href="/brands" className="portal-action focus-ring">Відкрити матеріали</Link>
        </div> : !results.length && <p role="status">Нічого не знайдено. Спробуйте інший запит.</p>}
      </div>
    </dialog>
  </>;
}
