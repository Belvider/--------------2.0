"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, ArrowUpRight } from "lucide-react";
import type { Showcase } from "@/lib/dashboard-preferences";
import { requestJson, getRequestError } from "@/lib/http-client";
import { AdminImageField } from "./AdminImageField";

type Slide = Showcase["slides"][number];
type Lesson = { id: number; label: string };
const input = "focus-ring mt-2 block w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white";
export function ShowcaseEditor({ initial, lessons }: { initial: Showcase; lessons: Lesson[] }) {
  const router = useRouter();
  const [include, setInclude] = useState(initial.includeDevices);
  const nextId = useRef(initial.slides.length);
  const [slides, setSlides] = useState(() => initial.slides.map((slide, id) => ({ ...slide, id })));
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const disabled = pending || !lessons.length || slides.length >= 4;
  function change(index: number, patch: Partial<Slide>) {
    setSlides(items => items.map((item, i) => index === i ? { ...item, ...patch } : item));
  }
  function move(index: number, delta: number) {
    const items = [...slides];
    items.splice(index + delta, 0, ...items.splice(index, 1));
    setSlides(items);
  }
  async function save() {
    setPending(true);
    setError("");
    setStatus("");
    try {
      const body: Showcase = { includeDevices: include, slides: slides.map(({ moduleId, title, copy, image }) => ({ moduleId, title, copy, image })) };
      await requestJson("/api/admin/showcase", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      setStatus("Зміни збережено");
      router.refresh();
    } catch (err) { setError(getRequestError(err)); }
    finally { setPending(false); }
  }
  return <form className="min-w-0 space-y-5" onSubmit={e => { e.preventDefault(); void save(); }}
    onChange={() => { setStatus(""); setError(""); }} onClick={() => { if (!pending) setStatus(""); }}>
    <div className="admin-heading">
      <div><h1>Новинки на головній</h1>
        <p>Додайте до чотирьох карток із посиланнями на уроки. Вони з’являться перед оглядами Apple.</p>
      </div>
      <Link className="desk-button focus-ring" href={include || slides.length ? "/dashboard#product-story" : "/dashboard"}>
        Перейти на головну <ArrowUpRight size={16} />
      </Link>
    </div>
    <label className="flex items-center gap-3 text-sm font-medium">
      <input type="checkbox" checked={include} disabled={pending} onChange={e => setInclude(e.target.checked)} className="size-5 accent-teal-300" />
      Показувати стандартні огляди Apple
    </label>
    {!include && !slides.length && <p className="text-sm text-slate-300">Після збереження вітрину буде приховано.</p>}
    {slides.map((slide, i) => <fieldset disabled={pending} key={slide.id} className="desk-panel min-w-0 space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Картка {i + 1}</h2>
        <div className="flex gap-2">
          <button type="button" className="desk-button focus-ring" aria-label="Перемістити вище" disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
          <button type="button" className="desk-button focus-ring" aria-label="Перемістити нижче" disabled={i === slides.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
          <button type="button" className="desk-button focus-ring" aria-label="Видалити картку" onClick={() => setSlides(slides.filter(row => row.id !== slide.id))}><Trash2 size={16} /></button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-4 text-sm">
          <label className="block">Урок
            <select required className={input} value={lessons.some(l => l.id === slide.moduleId) ? slide.moduleId : ""}
              onChange={e => change(i, { moduleId: Number(e.target.value) })}>
              <option value="">Оберіть опублікований урок</option>
              {lessons.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </label>
          <label className="block">Заголовок
            <input required minLength={2} maxLength={54} className={input} value={slide.title} onChange={e => change(i, { title: e.target.value })} />
          </label>
          <label className="block">Короткий опис
            <textarea rows={3} required minLength={2} maxLength={155} className={input} value={slide.copy} onChange={e => change(i, { copy: e.target.value })} />
          </label>
        </div>
        <div className="min-w-0 [&_input]:max-w-full">
          <AdminImageField folder="modules" label="Фото для вітрини" value={slide.image} onChange={image => change(i, { image })}
            placeholder="/materials/…" helperText="Виберіть фото з медіабібліотеки або залиште поле порожнім для автоматичної обкладинки уроку." />
        </div>
      </div>
    </fieldset>)}
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    <div className="flex flex-wrap items-center gap-3">
      <button className="desk-button focus-ring" type="button" disabled={disabled}
        onClick={() => setSlides([...slides, { moduleId: 0, title: "", copy: "", image: "", id: nextId.current++ }])}>
        <Plus size={16}/>Додати картку
      </button>
      <button type="submit" className="desk-button primary focus-ring" disabled={pending}>{pending ? "Зберігаємо…" : "Зберегти зміни"}</button>
      <p role="status" className="text-sm text-teal-200">{status}</p>
    </div>
  </form>;
}
