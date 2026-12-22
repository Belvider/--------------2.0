"use client";

import Image from "next/image";
import Link from "next/link";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import type { HomeShowcase } from "@/lib/dashboard-preferences";
import { ArrowUpRight, ArrowUp, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { detailTransform, lessons } from "@/lib/product-lessons";
import { useMotionSetting } from "@/lib/motion";
import { ProductPhoto } from "@/components/ProductPhoto";
import styles from "./ProductStory.module.css";

const devices = [
  { model: lessons[0], color: 1, part: 0, title: "Той самий кадр.", accent: "Більше деталей.",
    copy: "Зніміть об’єкт на 1× і 4× з одного місця. Знайдіть деталь, яку легше помітити на другому фото." },
  { model: lessons[1], color: 1, part: 1, title: "Два вікна.", accent: "Один екран.",
    copy: "Відкрийте фото й нотатки поруч на розгорнутому екрані. Запишіть деталі знімка, залишаючи його перед очима." },
  { model: lessons[2], color: 0, part: 1, title: "Керуйте звуком", accent: "на дотик.",
    copy: "Поверніть Digital Crown, щоб змінити гучність. Натисніть один раз, щоб поставити музику на паузу." },
  { model: lessons[3], color: 1, part: 0, title: "Час видно", accent: "з першого погляду.",
    copy: "Увімкніть Always‑On і опустіть руку. Покажіть, як змінюється яскравість циферблата та що залишається на екрані." }
];

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function ProductStory({ login = false, showcase }: { login?: boolean; showcase?: HomeShowcase }) {
  const chapters = [
    ...(showcase?.slides ?? []).map((custom, i) => ({
      custom, model: null, title: custom.title, copy: custom.copy, accent: "", color: 0, part: 0,
      name: custom.brand + " · " + custom.category, key: "news-" + i, moduleId: custom.moduleId
    })),
    ...(showcase?.includeDevices === false ? [] : devices.map((item, i) => ({
      ...item, custom: null, name: item.model.name, key: item.model.name, moduleId: showcase?.devices[i]
    })))
  ];
  const host = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [colors, setColors] = useState(() => chapters.map(item => item.color));
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const enabled = useMotionSetting();
  const active = useRef(0);
  const chapter = chapters[index];
  const finish = chapter?.model?.finishes[colors[index]];
  const part = chapter?.model?.parts[chapter.part];

  function select(next: number) {
    if (active.current === next) return;
    active.current = next;
    setZoomed(false);
    setIndex(next);
  }

  useEffect(() => {
    const track = host.current;
    const panel = stage.current;
    if (chapters.length <= 1 || !track || !panel || !enabled || !window.ResizeObserver || !window.IntersectionObserver) return;
    let frame = 0;
    let shown = false;
    function update() {
      frame = 0;
      if (!track || !panel || !shown || !track.hasAttribute("data-pinned")) return;
      const rect = track.getBoundingClientRect();
      const start = parseFloat(getComputedStyle(panel).top);
      const span = rect.height - panel.offsetHeight;
      if (span < 1) return;
      const progress = clamp((start - rect.top) / span, 0, 1);
      const position = progress * (chapters.length - 1);
      select(Math.round(position));
      // Move continuously through a crossfade, including when scrolling back.
      panel.style.setProperty("--offset", (.5 * Math.sin(position * Math.PI)).toFixed(4));
      panel.style.setProperty("--read", progress.toFixed(4));
    }
    function schedule() {
      if (!frame && shown) frame = requestAnimationFrame(update);
    }
    function measure() {
      if (!track || !panel) return;
      const available = window.innerHeight - (!login && window.innerWidth < 1024 ? 94 : 24);
      // In landscape, at large font sizes and on short screens the same
      // controls work as a manual gallery, with no forced scroll distance.
      const fits = window.innerWidth > 740 && panel.offsetHeight <= available;
      track.style.setProperty("--pin-top", Math.max(12, (available - panel.offsetHeight) / 2 + 12) + "px");
      track.toggleAttribute("data-pinned", fits);
      if (!fits) {
        panel.style.removeProperty("--offset");
        panel.style.removeProperty("--read");
      }
      schedule();
    }
    const visibility = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      schedule();
    }, { rootMargin: "50% 0px" });
    const sizes = new ResizeObserver(measure);
    sizes.observe(panel);
    visibility.observe(track);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      visibility.disconnect();
      track.removeAttribute("data-pinned");
      track.style.removeProperty("--pin-top");
      panel.style.removeProperty("--offset");
      panel.style.removeProperty("--read");
    };
  }, [enabled, login, chapters.length]);

  function go(next: number) {
    const track = host.current;
    const panel = stage.current;
    if (!track || !panel || chapters.length <= 1) return;
    if (!track.hasAttribute("data-pinned")) {
      select(next);
      return;
    }
    const top = window.scrollY + track.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).top);
    const travel = track.offsetHeight - panel.offsetHeight;
    window.scrollTo({ top: top + travel * next / (chapters.length - 1), behavior: "smooth" });
  }

  if (!chapter) return null;
  return (
    <section ref={host} id="product-story" data-product-story="" aria-label="Демонстрації пристроїв"
      className={`${styles.track} ${login ? styles.public : ""}`}
      style={{ "--tone": finish?.light ?? "111 231 209" } as CSSProperties}
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "Escape") setZoomed(false);
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          go(clamp(index + (event.key === "ArrowRight" ? 1 : -1), 0, chapters.length - 1));
        }
      }}>
      <div className={styles.panel} ref={stage} data-zoomed={zoomed}>
        <div className={styles.light} aria-hidden="true" />
        <div className={styles.top}>
          <span>Техніка зблизька</span>
          {login ? <a className="focus-ring" href="#sign-in">До входу <ArrowUp size={15} aria-hidden="true" /></a>
            : <span>Огляд новинок</span>}
        </div>
        <div className={styles.scene}>
          <div className={styles.copy} aria-live="polite" aria-atomic="true">
            {chapters.map((item, i) => (
              <div key={item.key} className={styles.words} data-custom={!!item.custom} aria-hidden={i !== index}>
                <p className={styles.model}>{item.name}</p>
                <h2>{item.title} <span>{item.accent}</span></h2>
                <p className={styles.task}>{item.copy}</p>
              </div>
            ))}
            <div className={styles.actions}>
            {chapter.moduleId && <Link className={`focus-ring ${styles.lesson}`} href={`/module/${chapter.moduleId}`}>До уроку <ArrowUpRight size={16} /></Link>}
            {part && <button type="button" className={`focus-ring ${styles.zoom}`} aria-pressed={zoomed}
              onClick={() => setZoomed(value => !value)}>
              {zoomed ? <Minus size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
              {zoomed ? "Весь пристрій" : part.name}
            </button>}
            </div>
          </div>
          <div className={styles.display}>
            <div className={styles.studio} aria-hidden="true"
              onTouchStart={event => {
                const touch = event.touches[0];
                swipe.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
              }}
              onTouchCancel={() => { swipe.current = null; }}
              onTouchEnd={event => {
                if (!swipe.current) return;
                const dx = event.changedTouches[0].clientX - swipe.current.x;
                const dy = event.changedTouches[0].clientY - swipe.current.y;
                swipe.current = null;
                if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.4)) {
                  go(clamp(index + (dx < 0 ? 1 : -1), 0, chapters.length - 1));
                }
              }}>
              {chapters.map(({ model, custom, key }, i) => (
                <div className={styles.shot} key={key} data-custom={!!custom} data-current={i === index}>
                  <div className={styles.lens} style={{ transform: part && zoomed && index === i ? detailTransform(part) : undefined }}>
                    {custom ? (custom.image
                      ? <Image src={custom.image} alt="" fill unoptimized />
                      : <ModuleArtwork brand={custom.brand} category={custom.category} title={custom.lesson} />)
                      : <ProductPhoto item={model} finish={model.finishes[colors[i]]} priority={false} sizes="(max-width: 740px) 145vw, 1024px" />}
                  </div>
                </div>
              ))}
            </div>
            {chapter.model && finish && <div className={styles.finishes} role="group" aria-label={`Колір корпусу · ${chapter.model.name}`}>
              {chapter.model.finishes.map((option, i) => (
                <button key={option.image} type="button" className="focus-ring"
                  aria-label={option.name} title={option.name} aria-pressed={i === colors[index]}
                  onClick={() => setColors(prev => prev.map((value, n) => n === index ? i : value))}>
                  <span style={{ backgroundColor: option.color }} />
                </button>
              ))}
              <span aria-live="polite">{finish.name}</span>
            </div>}
          </div>
        </div>
        {chapters.length > 1 && <div className={styles.controls} data-many={chapters.length > 4} data-scene-controls="">
          <span className={styles.count} aria-hidden="true">0{index + 1} <span>/ 0{chapters.length}</span></span>
          <div className={styles.rail} role="group" aria-label="Оберіть пристрій">
            {chapters.map(({name, key, custom}, i) => <button type="button" key={key}
              className="focus-ring" aria-label={custom?.title ?? name} aria-current={index === i ? "true" : undefined}
              title={custom?.title ?? name} onClick={() => go(i)}><span /></button>)}
          </div>
          <button className="focus-ring" aria-label="Попередній пристрій" type="button" onClick={() => go(index - 1)} disabled={!index}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button className="focus-ring" aria-label="Наступний пристрій" type="button" onClick={() => go(index + 1)} disabled={index === chapters.length - 1}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>}
      </div>
    </section>
  );
}
