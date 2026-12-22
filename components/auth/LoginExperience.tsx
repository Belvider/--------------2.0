"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { detailTransform, lessons } from "@/lib/product-lessons";
import { ProductPhoto } from "@/components/ProductPhoto";
import { LightSweep } from "@/components/LightSweep";

export function LessonShowcase() {
  const [index, setIndex] = useState(0);
  const [colors, setColors] = useState(() => lessons.map(() => 0));
  const [selection, setSelection] = useState<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lesson = lessons[index];
  const finish = lesson.finishes[colors[index]];
  const detail = selection === null ? null : lesson.parts[selection];

  function show(next: number) {
    setSelection(null);
    setIndex((next + lessons.length) % lessons.length);
  }

  return (
    <section
      className="login-lessons"
      aria-label="Картки з навчальних матеріалів"
      data-zoomed={!!detail}
      style={{ "--product-light": finish.light } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === "Escape") setSelection(null);
        if (event.key === "ArrowLeft") show(index - 1);
        if (event.key === "ArrowRight") show(index + 1);
      }}
      onTouchStart={({ touches }) => {
        touchStart.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={({ changedTouches }) => {
        if (!touchStart.current) return;
        const dx = changedTouches[0].clientX - touchStart.current.x;
        const dy = changedTouches[0].clientY - touchStart.current.y;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      <div className="login-stage">
        <LightSweep />
        <div className="login-window" aria-hidden="true">
          <div className="login-models">
            {lessons.map((item, i) => (
              <div
                key={item.name}
                className="login-model"
                data-current={i === index}
                style={i === index && detail ? {
                  transform: detailTransform(detail)
                } : undefined}
              >
                <ProductPhoto item={item} finish={item.finishes[colors[i]]} priority={i === 0} />
              </div>
            ))}
          </div>
        </div>

        {lesson.parts.map((part, i) => {
          const expanded = i === selection;
          return (
            <button
              key={i}
              type="button"
              className="login-point focus-ring"
              data-side={i === 0 ? "left" : "right"}
              style={expanded ? { left: "91%", top: "9%" } : { left: part.x / 6 + "%", top: part.y / 4 + "%" }}
              aria-expanded={expanded}
              aria-controls="login-tip"
              aria-label={expanded ? "Показати весь пристрій" : "Роздивитися деталь — " + part.name}
              disabled={!!detail && !expanded}
              onClick={() => setSelection(expanded ? null : i)}
            >
              <span className="login-point-icon"><Plus size={19} strokeWidth={2.4} aria-hidden="true" /></span>
              <span className="login-point-label">{part.name}</span>
            </button>
          );
        })}
      </div>

      <div className="login-finishes" role="group" aria-label="Колір пристрою">
        {lesson.finishes.map((option, i) => (
          <button
            key={option.image}
            type="button"
            className="login-swatch focus-ring"
            aria-label={option.name}
            aria-pressed={option === finish}
            onClick={() => setColors((values) => values.map((value, n) => n === index ? i : value))}
          >
            <span style={{ backgroundColor: option.color }} />
          </button>
        ))}
        <span className="login-finish-name" aria-hidden="true">{finish.name}</span>
      </div>

      <div className="login-caption" id="login-tip" aria-live="polite" aria-atomic="true">
        <span className="sr-only">Картка {index + 1} з {lessons.length}. {detail && lesson.name}</span>
        <div key={detail?.name ?? lesson.name} className="login-tip">
          <h2>{detail?.name ?? lesson.name}</h2>
          <p>{detail?.tip ?? lesson.question}</p>
        </div>
      </div>
      <div className="login-controls">
        <button type="button" className="login-arrow focus-ring" aria-label="Попередня картка" onClick={() => show(index - 1)}>
          <ChevronLeft size={21} aria-hidden="true" />
        </button>
        <div className="login-indicators">
          {lessons.map((item, i) => (
            <button
              key={item.name}
              type="button"
              className="focus-ring"
              aria-current={i === index ? "true" : undefined}
              aria-label={item.name}
              onClick={() => show(i)}
            >
              <Image
                src={item.finishes[colors[i]].image}
                alt=""
                width={44}
                height={30}
                style={{ transform: item.transform, clipPath: item.crop }}
              />
            </button>
          ))}
        </div>
        <button type="button" className="login-arrow focus-ring" aria-label="Наступна картка" onClick={() => show(index + 1)}>
          <ChevronRight size={21} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
