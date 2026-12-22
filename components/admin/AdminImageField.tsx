"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Images, Upload, X } from "lucide-react";
import type { AdminMediaFolder } from "@/lib/admin-media-config";
import { getRequestError, requestJson } from "@/lib/http-client";

const AdminMediaLibrary = dynamic(() => import("@/components/admin/AdminMediaLibrary").then(m => m.AdminMediaLibrary));

type AdminImageFieldProps = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  folder: AdminMediaFolder;
  placeholder?: string;
  helperText?: string;
  previewClassName?: string;
};

export function AdminImageField({
  label,
  value,
  onChange,
  folder,
  placeholder = "URL зображення",
  helperText,
  previewClassName
}: AdminImageFieldProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [dropping, setDropping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState<{ src: string; dimensions?: string }>();
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<AbortController | null>(null);
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; }, [onChange]);
  useEffect(() => () => upload.current?.abort(), []);

  async function addPhoto(file?: File) {
    if (!file || upload.current) return;
    if (!/^image\/(jpeg|png|webp|avif|svg\+xml)$/.test(file.type) || file.size > 12 * 1024 * 1024) {
      setError("Виберіть JPG, PNG, WebP, AVIF або SVG до 12 МБ.");
      return;
    }
    const controller = new AbortController();
    upload.current = controller;
    setBusy(true);
    setError("");
    setIsOpen(false);
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    try {
      const { item } = await requestJson<{ item: { url: string } }>("/api/admin/media", {
        method: "POST", body, signal: controller.signal
      });
      if (!controller.signal.aborted) change.current(item.url);
    } catch (cause) {
      if (!controller.signal.aborted) setError(getRequestError(cause));
    } finally {
      upload.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="photo-editor" aria-busy={busy}>
      {label && <p>{label}</p>}
      <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
        onChange={event => { void addPhoto(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" disabled={busy} className={clsx("photo-drop", previewClassName)} data-drop={dropping}
        onDragOver={event => { event.preventDefault(); setDropping(true); }}
        onDragLeave={() => setDropping(false)}
        onDrop={event => { event.preventDefault(); setDropping(false); void addPhoto(event.dataTransfer.files[0]); }}
        onClick={() => input.current?.click()}>
        {value && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label ?? "Попередній перегляд"} key={value} loading="lazy" decoding="async"
            onLoad={({ currentTarget: img }) => setInfo({ src: value, dimensions: img.naturalWidth + " × " + img.naturalHeight })}
            onError={() => setInfo({ src: value })} />
          {info?.src === value && <small>{info.dimensions ?? "Зображення не відкривається. Перевірте адресу."}</small>}
        </>}
        <span><Upload size={16} />{busy ? "Завантажуємо…" : value ? "Замінити фото" : "Завантажити фото"}</span>
        <small>Або перетягніть файл сюди</small>
      </button>
      <div className="photo-actions">
        <button type="button" disabled={busy} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          <Images size={16} />{isOpen ? "Сховати бібліотеку" : "Медіабібліотека"}
        </button>
        {value && <button type="button" disabled={busy} aria-label="Прибрати фото з поля" title="Прибрати фото з поля"
          onClick={() => { setError(""); onChange(""); }}><X size={16} /></button>}
      </div>
      <input value={value} disabled={busy} aria-label={placeholder} placeholder={placeholder}
        className="focus-ring rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white"
        onChange={event => { setError(""); onChange(event.target.value); }} />
      {helperText && <small>{helperText}</small>}
      {error && <p role="alert">{error}</p>}
      {isOpen && <AdminMediaLibrary compact fixedFolder={folder} selectedUrl={value}
        onSelect={url => { onChange(url); setError(""); setIsOpen(false); }}
        title="Вибір зображення" description="Оберіть фото з бібліотеки або завантажте нове." />}
    </div>
  );
}
