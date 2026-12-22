"use client";

import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useEffect, useRef } from "react";
import type { LessonModel } from "@/lib/lesson-comparison";
import { CatalogPhoto } from "./CatalogPhoto";
import styles from "./ModuleViewer.module.css";

type Props = {
  models: LessonModel[];
  index: number;
  select: (index: number) => void;
  enlarge: (model: LessonModel) => void;
};

// Read a tiny local preview. Weight saturated pixels more heavily so studio
// backgrounds, shadows and highlights don't wash out the product finish.
function photoLight(image: HTMLImageElement) {
  if (!image.naturalWidth || new URL(image.src, location.href).origin !== location.origin) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  try {
    ctx.drawImage(image, 0, 0, 24, 24);
    const pixels = ctx.getImageData(0, 0, 24, 24).data;
    const sum = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, alpha] = pixels.subarray(i, i + 4);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (alpha < 140 || chroma < 18) continue;
      const w = chroma * chroma;
      sum[0] += r * w;
      sum[1] += g * w;
      sum[2] += b * w;
      weight += w;
    }
    if (!weight) return;
    const low = Math.min(...sum);
    const span = Math.max(...sum) - low;
    if (span / weight < 14) return;
    return sum.map(channel => Math.round(110 + 137 * (channel - low) / span)).join(" ");
  } catch { return; }
}

export function LessonGallery({ models, index, select, enlarge }: Props) {
  const gallery = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const model = models[index];
  useEffect(() => {
    const el = gallery.current;
    const image = el?.querySelector("img");
    if (!el || !image) return;
    const light = () => el.style.setProperty("--light", photoLight(image) ?? "158 200 244");
    if (image.complete) light();
    else image.addEventListener("load", light, { once: true });
    return () => image.removeEventListener("load", light);
  }, [model?.image, model?.anchor]);
  const move = (step: number) => select((index + step + models.length) % models.length);
  if (!model) return null;
  return (
    <div ref={gallery} className={styles.gallery} data-hero-art="" role="group" aria-label="Моделі в уроці"
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className={styles.galleryFrame}>
        <button type="button" className={`focus-ring ${styles.galleryPhoto}`}
          aria-label={`Роздивитися фото — ${model.title}`} aria-haspopup="dialog"
          onTouchStart={event => {
            const touch = event.touches[0];
            start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchCancel={() => { start.current = null; }}
          onTouchEnd={event => {
            if (!start.current) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.current.x;
            const dy = touch.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx > 0 ? -1 : 1);
          }}
          onClick={() => enlarge(model)}>
          <span className={styles.gallerySlide} key={model.anchor}>
            <CatalogPhoto src={model.image} alt={model.title} priority />
          </span>
          <span className={styles.expandIcon}><Expand size={16} aria-hidden="true" /></span>
        </button>
      </div>
      <div className={styles.galleryControls}>
        <button className="focus-ring" type="button" aria-label="Попередня модель" onClick={() => move(-1)}>
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <span aria-live="polite" aria-atomic="true">
          <span className="sr-only">{index + 1} з {models.length}. </span>{model.title}
        </span>
        <button className="focus-ring" type="button" aria-label="Наступна модель" onClick={() => move(1)}>
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
