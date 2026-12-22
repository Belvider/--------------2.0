"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Columns2, List, Expand } from "lucide-react";
import { Fragment, memo, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ModuleCatalogProduct, ModuleContentBlock } from "@/lib/module-content";
import { getVideoSource } from "@/lib/video-source";
import { getRequestError, requestJson } from "@/lib/http-client";
import { learningUpdated } from "@/lib/learning-updates";
import { initialPair, parseOverviewItem, selectFirstModel, type LessonModel } from "@/lib/lesson-comparison";
import { LessonGallery } from "./LessonGallery";
import { chapterIllustrations } from "@/lib/lesson-illustrations";
import { lessonPhotoNote, type PhotoNote } from "@/lib/lesson-photo-notes";
import { LessonComparison } from "./LessonComparison";
import { CatalogPhoto } from "./CatalogPhoto";
import { getLessonCaption } from "@/lib/lesson-captions";
import { revealDetails } from "@/components/module/LessonDetails";
import { PhotoDialog, type Photo } from "./PhotoDialog";
import { SaveButton } from "@/components/home/SavedMaterials";
import { MaterialPermalink as MaterialLink } from "@/components/MaterialPermalink";
import { LearningGuideOverview, LearningGuideResources, LearningGuideLinks, LearningSourceReferences } from "@/components/module/ModuleLearningGuide";
import { getModuleLearningGuide, type LearningGuide } from "@/lib/learning-guide";
import { getFactAnchor, getModuleBlockAnchor, getProductAnchor, getProductDetailAnchor, prepareSearchableHtml } from "@/lib/content-anchors";
import { observeLesson, restoreTopics } from "@/lib/lesson-reading";
import { CatalogSearch } from "./CatalogSearch";
import styles from "./ModuleViewer.module.css";

type ModuleViewerProps = {
  preview?: boolean;
  withPhotoNotes?: boolean;
  moduleId: number;
  blocks: ModuleContentBlock[];
  initialProgressPct: number;
  readerId?: string;
  version?: string;
  serverSeen?: number[];
  resumeTarget?: string;
  hasQuiz: boolean;
  nextLesson?: {
    id: number;
    title: string;
    minutes: number;
    progress: number;
    artwork: React.ReactNode;
  } | null;
  hero?: {
    initialStatus: string;
    completed: boolean;
    details: React.ReactNode;
    artwork: React.ReactNode;
    catalog?: { models: LessonModel[]; catalogId: number };
    result: React.ReactNode;
  };
};

const colorToneMap: Record<string, string> = {
  black: "#202124",
  "space black": "#171717",
  white: "#f7f8fa",
  silver: "#d9dde2",
  "space gray": "#5f6368",
  graphite: "#5f6368",
  gold: "#d0b085",
  "radiant gold": "#d7b76d",
  "dark bronze": "#665344",
  "light gold": "#e3ccb1",
  "natural titanium": "#9a8f82",
  "black titanium": "#3c3d42",
  "white titanium": "#f0f2f4",
  "blue titanium": "#7e8ca2",
  "desert titanium": "#b58d6a",
  "pacific blue": "#6f94ab",
  "sierra blue": "#9fb7d6",
  blue: "#7ca7ff",
  "deep blue": "#285da8",
  "mist blue": "#a9c7e8",
  "sky blue": "#9fd3f5",
  glacier: "#c5dce4",
  burgundy: "#6c293d",
  "night sky": "#263448",
  "night blue": "#263746",
  "pearl white": "#f0ece4",
  "star white": "#f2f1ed",
  ultramarine: "#3549d8",
  teal: "#51b8b0",
  green: "#76ad90",
  "midnight green": "#5c6b60",
  "alpine green": "#667a66",
  red: "#c83d3d",
  yellow: "#f2d260",
  coral: "#ef8d7f",
  pink: "#f4b4cf",
  "soft pink": "#f0dce0",
  purple: "#b39adf",
  "deep purple": "#655089",
  lavender: "#c7b7ef",
  sage: "#9eaf95",
  starlight: "#ece6d7",
  midnight: "#2f3647",
  orange: "#f48a3a",
  "cosmic orange": "#ed7b2f",
  "cloud white": "#f4f6f8"
};

function getColorTone(label: string) {
  const normalized = label.toLowerCase();

  for (const [token, tone] of Object.entries(colorToneMap).sort(([left], [right]) => right.length - left.length)) {
    if (normalized.includes(token)) {
      return tone;
    }
  }

  return "#cbd5e1";
}

function ProductCatalogCard({ product, anchor, requestedAnchor, navigationRequest, canCompare, guide }: {
  product: ModuleCatalogProduct; anchor: string; requestedAnchor: string; navigationRequest: number; canCompare: boolean;
  guide?: LearningGuide | null;
}) {
  const defaultColorIndex = Math.max(product.colors.findIndex((color) => color.default), 0);
  const [activeColorIndex, setActiveColorIndex] = useState(defaultColorIndex);
  const activeColor = product.colors[activeColorIndex] ?? product.colors[0];
  const overview = product.overview.map(parseOverviewItem);
  // Some imported cards repeat the same line in both lists. Keep the original
  // deep link on the specification even when the repeated text is omitted.
  const shared = new Map<number, number>();
  const highlights = product.highlights.map((item, index) => ({ item, index })).filter(({ item, index }) => {
    const match = product.overview.findIndex(line => line.trim() === item.trim());
    if (match < 0 || shared.has(match)) return true;
    shared.set(match, index);
    return false;
  });
  function specs() {
    if (!overview.length) return null;
    return <dl className={styles.keySpecs}>
      {overview.map((item, index) => {
        const spec = getProductDetailAnchor(anchor, "spec", index);
        const duplicate = shared.has(index) ? getProductDetailAnchor(anchor, "highlight", shared.get(index)) : undefined;
        return <div key={spec} id={spec} data-material-anchor={spec} className={styles.specification}
          data-short={!!item.label && item.value.length <= 24 || undefined}>
          <dt className={item.label ? undefined : "sr-only"}>{item.label || "Характеристика"}</dt>
          <dd className={item.label ? undefined : "col-span-full"} id={duplicate} data-material-anchor={duplicate}>
            {item.value}<SaveButton compact anchor={spec} title={product.title + " · " + product.overview[index]} />
            <MaterialLink anchor={spec} title={product.overview[index]} compact className={styles.inlinePermalink} />
          </dd>
        </div>;
      })}
    </dl>;
  }
  function points() {
    return <ul className={styles.highlights}>{highlights.map(({ item, index }) => {
      const id = getProductDetailAnchor(anchor, "highlight", index);
      return <li key={id} id={id} data-material-anchor={id}>
        {item}<SaveButton compact anchor={id} title={product.title + " · " + item} /><MaterialLink anchor={id} title={item} compact className={styles.inlinePermalink} />
      </li>;
    })}</ul>;
  }
  useEffect(() => {
    const colorIndex = product.colors.findIndex((_, index) => getProductDetailAnchor(anchor, "color", index) === requestedAnchor);
    if (colorIndex >= 0) setActiveColorIndex(colorIndex);
  }, [anchor, product.colors, requestedAnchor, navigationRequest]);
  const photoLabel = activeColor && activeColor.caption && activeColor.caption !== product.title
    ? `${product.title}, ${activeColor.caption}` : product.title;

  return (
    <article
      id={anchor}
      data-material-anchor={anchor}
      tabIndex={-1}
      className={styles.productCard}
    >
      <span id={product.slug} data-product-legacy-anchor aria-hidden="true" />
      <div className={activeColor ? styles.productLayout : undefined}>
        {activeColor ? <div className={styles.productVisual} data-product-visual="">
          <button data-photo-preview type="button" aria-haspopup="dialog" aria-label={`Роздивитися фото — ${photoLabel}`}
            className={`focus-ring ${styles.productImageFigure}`}>
            <CatalogPhoto key={activeColor.imageUrl} src={activeColor.imageUrl} alt={photoLabel} />
            <span className={styles.expandIcon}><Expand size={16} aria-hidden="true" /></span>
          </button>

          {/* Show a selector only when there is another photo to choose. */}
          {product.colors.length > 0 && (
            <div className="mt-3 sm:mt-5">
              {product.colors.length > 1 && <div className="flex flex-wrap justify-center gap-1.5">
                {product.colors.map((color, index) => {
                  const active = index === activeColorIndex;
                  const tone = getColorTone(color.label);
                  return (
                    <button
                      key={`${product.slug}-dot-${index}`}
                      id={getProductDetailAnchor(anchor, "color", index)}
                      data-material-anchor={getProductDetailAnchor(anchor, "color", index)}
                      type="button"
                      onClick={() => setActiveColorIndex(index)}
                      title={color.label}
                      aria-label={`${product.title}: ${color.label}`}
                      aria-pressed={active}
                      className={product.variantType === "model"
                        ? `focus-ring min-h-10 rounded-full border px-3.5 py-1 text-sm font-medium transition ${active
                          ? "border-[color:var(--brand-strong)] bg-[rgba(40,178,158,0.12)] text-[color:var(--brand-strong)]"
                          : "border-white/15 text-slate-300 hover:border-white/30"}`
                        : "focus-ring group flex size-9 items-center justify-center rounded-full"}
                    >
                      {product.variantType === "model" ? color.label : <span
                        aria-hidden="true"
                        className={`size-[1.375rem] rounded-full transition-all duration-150 ${active
                          ? "ring-2 ring-[color:var(--brand-strong)] ring-offset-2 ring-offset-[rgba(15,11,23,0.9)]"
                          : "opacity-60 group-hover:opacity-90"}`}
                        style={{ backgroundColor: tone, border: "1.5px solid rgba(255,255,255,0.15)" }}
                      />}
                    </button>
                  );
                })}
              </div>}
              {activeColor && (
                <p id={product.colors.length === 1 ? getProductDetailAnchor(anchor, "color", 0) : undefined} data-material-anchor={product.colors.length === 1 ? getProductDetailAnchor(anchor, "color", 0) : undefined} className={`${product.colors.length > 1 ? "mt-2 " : ""}text-center text-sm font-medium text-slate-400`}>
                  {activeColor.caption || activeColor.label}
                  <MaterialLink anchor={getProductDetailAnchor(anchor, "color", activeColorIndex)} title={`${product.title}: ${activeColor.caption || activeColor.label}`} compact className={styles.inlinePermalink} />
                </p>
              )}
            </div>
          )}
          {canCompare && activeColor.imageUrl && (
            <a className={`focus-ring ${styles.compareProduct}`} data-lesson-extra=""
              href="#compare-models" data-compare-product={anchor} aria-label={`Порівняти — ${product.title}`}>
              <Columns2 size={16} aria-hidden="true" /> Порівняти
            </a>
          )}
        </div> : null}

        <div className={styles.productInfo}>
          {product.family && product.family.trim() !== product.title.trim() && (
            <p className={styles.productFamily}>{product.family}</p>
          )}
          <h3>{product.title} <SaveButton compact anchor={anchor} title={product.title} /></h3>
          {product.summary && <p id={getProductDetailAnchor(anchor, "summary")} data-material-anchor={getProductDetailAnchor(anchor, "summary")} className={styles.productSummary}>
            {product.summary}<MaterialLink anchor={getProductDetailAnchor(anchor, "summary")} title={product.title} compact className={styles.inlinePermalink} />
          </p>}
          {specs()}
          {highlights.length > 0 && (
            <div className={styles.productDetails}>
              <h4>Особливості моделі</h4>
              {points()}
            </div>
          )}
          {guide && <LearningSourceReferences guide={guide} anchor={anchor} />}
        </div>
      </div>
    </article>
  );
}

function classifyPowerStationCapacity(recommendedWh: number) {
  if (recommendedWh <= 500) return "≈ 300–500 Wh";
  if (recommendedWh <= 750) return "≈ 700 Wh";
  if (recommendedWh <= 1000) return "≈ 700–1000 Wh";
  if (recommendedWh <= 1500) return "≈ 1000–1500 Wh";
  if (recommendedWh <= 2000) return "≈ 1500–2000 Wh";
  return "≥ 2000 Wh";
}

function formatPowerStationValue(value: number) {
  return new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: value >= 100 ? 0 : 1
  }).format(value);
}

function PowerStationCalculatorCard() {
  const [power, setPower] = useState("120");
  const [hours, setHours] = useState("4");
  const [efficiency, setEfficiency] = useState("0.85");
  const [resultHtml, setResultHtml] = useState("");

  function handleCalculate() {
    const powerValue = Number(power);
    const hoursValue = Number(hours);
    const efficiencyValue = Number(efficiency);

    if (
      !Number.isFinite(powerValue) ||
      !Number.isFinite(hoursValue) ||
      !Number.isFinite(efficiencyValue) ||
      powerValue <= 0 ||
      hoursValue <= 0 ||
      efficiencyValue < 0.6 ||
      efficiencyValue > 0.9
    ) {
      setResultHtml("<strong>Перевірте значення.</strong> Потужність і час мають бути більшими за нуль, а ККД — у межах 0,6–0,9.");
      return;
    }

    const minimumWh = (powerValue * hoursValue) / efficiencyValue;
    const recommendedWh = minimumWh * 1.25;
    const stationClass = classifyPowerStationCapacity(recommendedWh);

    setResultHtml(
      `<strong>Мінімально потрібно:</strong> ${formatPowerStationValue(minimumWh)} Wh.<br><strong>Із запасом 25%:</strong> ${formatPowerStationValue(recommendedWh)} Wh.<br><strong>Рекомендований клас станції:</strong> ${stationClass}.`
    );
  }

  function handleReset() {
    setPower("120");
    setHours("4");
    setEfficiency("0.85");
    setResultHtml("");
  }

  return (
    <div className="calc-card">
      <div className="calc-grid">
        <label className="calc-field">
          <span>Сумарна потужність навантаження (Вт)</span>
          <input type="number" min="1" step="1" value={power} onChange={(event) => setPower(event.target.value)} />
        </label>
        <label className="calc-field">
          <span>Час роботи (год)</span>
          <input type="number" min="0.1" step="0.5" value={hours} onChange={(event) => setHours(event.target.value)} />
        </label>
        <label className="calc-field">
          <span>ККД системи (0,6–0,9)</span>
          <input
            type="number"
            min="0.6"
            max="0.9"
            step="0.05"
            value={efficiency}
            onChange={(event) => setEfficiency(event.target.value)}
          />
        </label>
      </div>
      <div className="calc-actions">
        <button type="button" className="calc-button" onClick={handleCalculate}>
          Розрахувати
        </button>
        <button type="button" className="calc-button calc-button-secondary" onClick={handleReset}>
          Скинути
        </button>
      </div>
      {resultHtml ? <div className="calc-result" role="status" aria-live="polite" dangerouslySetInnerHTML={{ __html: resultHtml }} /> : null}
    </div>
  );
}

// Progress and request state must not replace imported HTML after a deep link
// focused a paragraph, heading or row inside it.
const RichTextFragment = memo(function RichTextFragment({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    container.current?.querySelectorAll("img").forEach(image => {
      if (image.closest("a, button")) return;
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-haspopup", "dialog");
      image.setAttribute("aria-label", image.alt ? `Роздивитися фото — ${image.alt}` : "Роздивитися фото");
      image.dataset.photoPreview = "";
    });
  }, [html]);
  return <div ref={container} className="rich-text" onKeyDown={event => {
    if (event.target instanceof HTMLImageElement && event.target.hasAttribute("data-photo-preview") &&
        (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.target.click();
    }
  }} dangerouslySetInnerHTML={{ __html: html }} />;
});

function PhotoExample({ note }: { note: PhotoNote }) {
  const pair = note.photos.length === 2;
  return (
    <figure className={styles.photoExample} data-pair={pair || undefined} data-lesson-extra="">
      <div className={styles.examplePhotos}>
        {note.photos.map(({ image, label }) => (
          <button key={image} type="button" className="focus-ring" data-photo-preview=""
            aria-label={`Роздивитися фото — ${label}`} aria-haspopup="dialog">
            <span className={styles.exampleFrame} data-square={image.endsWith(".png") || undefined}>
              <Image src={image} alt={label} data-lesson-photo={image} fill
                sizes={pair ? "(max-width: 680px) 40vw, 270px" : "(max-width: 680px) 88vw, 412px"} />
              <span className={styles.expandIcon}><Expand size={16} aria-hidden="true" /></span>
            </span>
            {pair && <span>{label}</span>}
          </button>
        ))}
      </div>
      <figcaption>
        {!pair && <strong>{note.photos[0].label}</strong>}
        {note.tip}
      </figcaption>
    </figure>
  );
}

const LessonBlock = memo(function LessonBlock({ block, anchor, requestedAnchor, navigationRequest, canCompare, examples, guide, note }: {
  note?: PhotoNote;
  block: ModuleContentBlock; anchor: string; requestedAnchor: string; navigationRequest: number; canCompare: boolean;
  examples?: LessonModel[] | false;
  guide?: LearningGuide | null;
}) {
  if (block.type === "video" && block.url) {
    const video = getVideoSource(block.url, block.provider);
    return (
      <div>
        <h2 className={styles.blockTitle}>
          {block.title}
        </h2>
        <div className="overflow-hidden rounded-[24px] border border-white/10 bg-black">
          {video?.kind === "video" ? (
            <video src={video.url} controls preload="metadata" className="aspect-video w-full" aria-label={block.title}>
              Ваш браузер не підтримує відтворення відео.
            </video>
          ) : video ? <iframe
            src={video.url}
            title={block.title}
            className="aspect-video w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          /> : <p role="alert" className="p-4 text-sm text-rose-200">Посилання на відео некоректне. Повідомте адміністратора.</p>}
        </div>
      </div>
    );
  }

  if (block.type === "pdf" && block.url) {
    return (
      <div>
        <h2 className={styles.blockTitle}>
          {block.title}
        </h2>
        <a
          href={block.url}
          target="_blank"
          rel="noreferrer"
          className="focus-ring inline-flex items-center gap-2.5 rounded-full border border-[rgba(40,178,158,0.24)] bg-[rgba(40,178,158,0.1)] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          Відкрити PDF
        </a>
      </div>
    );
  }

  if (block.type === "image" && block.url) {
    const caption = getLessonCaption(block.caption);
    return (
      <div>
        <h2 className={styles.blockTitle}>
          {block.title}
        </h2>
        <figure className={styles.lessonFigure}>
          <button data-photo-preview type="button" className={`focus-ring ${styles.illustration}`}
            aria-label={`Роздивитися фото — ${block.title}`} aria-haspopup="dialog">
            <Image src={block.url} data-lesson-photo={block.url} alt={block.title} width={960} height={600}
            sizes="(max-width: 1000px) 92vw, 960px" unoptimized={!block.url.startsWith("/materials/")} />
            <span className={styles.expandIcon}><Expand size={18} aria-hidden="true" /></span>
          </button>
          {caption && caption.trim() !== block.title.trim() && <figcaption>{caption}</figcaption>}
        </figure>
      </div>
    );
  }

  if (block.type === "facts") {
    return (
      <div className={styles.facts}>
        <h2 className={styles.blockTitle}>{block.title}</h2>
        <ol>
          {block.items?.map((item, i) => (
            <li key={item} id={getFactAnchor(anchor, i)} data-material-anchor={getFactAnchor(anchor, i)}>
              <span aria-hidden="true">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">{item}</span>
              <MaterialLink anchor={getFactAnchor(anchor, i)} title={`${block.title}: ${item}`} compact className={styles.rowPermalink} />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (block.type === "productCatalog") {
    return <section>
      <h2 className={styles.blockTitle}>{block.title}</h2>
      {block.products.map((product, index) =>
        <ProductCatalogCard key={product.slug} product={product} anchor={getProductAnchor(anchor, index)}
          requestedAnchor={requestedAnchor} navigationRequest={navigationRequest} canCompare={canCompare} guide={guide} />
      )}
    </section>;
  }

  if (block.type === "text") {
    const calculatorMarker = "<!-- power-station-calculator -->";
    const { html: preparedHtml, splitAt } = prepareSearchableHtml(block.html, anchor, {
      responsiveTables: true, splitAfterHeading: note?.afterHeading
    });
    const hasPowerStationCalculator = preparedHtml.includes(calculatorMarker);
    const showExample = note && !hasPowerStationCalculator && (!note.afterHeading || splitAt !== undefined);
    const textSegments = hasPowerStationCalculator ? preparedHtml.split(calculatorMarker)
      : splitAt !== undefined ? [preparedHtml.slice(0, splitAt), preparedHtml.slice(splitAt)] : [preparedHtml];
    const photos = examples === false || /<img\b/i.test(block.html) ? [] : chapterIllustrations(block.title, examples);
    const heading = <h2 className={styles.blockTitle}>{block.title}</h2>;

    return (
      <article className={styles.lessonText}>
        {photos.length ? (
          <header className={styles.illustratedHeading}>
            <div>
              {heading}
              {photos.length === 2 && photos.every(photo => photo.anchor) && (
                <a href="#compare-models" className={`focus-ring ${styles.chapterCompare}`} data-lesson-extra=""
                  data-compare-product={photos[0].anchor} data-compare-with={photos[1].anchor}>
                  <Columns2 size={17} aria-hidden="true" /> Порівняти ці моделі
                </a>
              )}
            </div>
            <div className={styles.chapterPhotos} data-lesson-extra="">
              {photos.map(photo => (
                <button key={photo.image} type="button" data-photo-preview="" className="focus-ring"
                  aria-haspopup="dialog" aria-label={`Роздивитися фото — ${photo.title}`}>
                  <span><CatalogPhoto src={photo.image} alt={photo.title} /></span>
                  {photo.anchor && <small>{photo.title}</small>}
                </button>
              ))}
            </div>
          </header>
        ) : heading}
        <div className="space-y-4">
          {textSegments.map((segment, index) => (
            <div key={`${block.title}-segment-${index}`} className="space-y-4">
              {segment.trim() ? <RichTextFragment html={segment} /> : null}
              {index === 0 && showExample && <PhotoExample note={note} />}
              {hasPowerStationCalculator && index < textSegments.length - 1 ? <PowerStationCalculatorCard /> : null}
            </div>
          ))}
        </div>
      </article>
    );
  }

  return <p className="text-sm text-slate-400">Не вдалося відкрити матеріал. Повідомте адміністратора.</p>;
});

export function ModuleViewer({ preview = false, moduleId, blocks, initialProgressPct, hasQuiz, hero, readerId: accountId, version, serverSeen, resumeTarget, nextLesson, withPhotoNotes }: ModuleViewerProps) {
  const readerId = preview ? undefined : accountId;
  const router = useRouter();
  const learningGuide = useMemo(() => getModuleLearningGuide(blocks, moduleId), [blocks, moduleId]);
  const hasCatalog = blocks.some(block => block.type === "productCatalog");
  const toolbarRef = useRef<HTMLElement>(null);
  const [activeTopic, setActiveTopic] = useState(0);
  const cacheKey = readerId && `lesson:${readerId}:${moduleId}:${blocks.length}:${version ?? ""}`;
  const [photo, setPhoto] = useState<Photo | null>(null);
  const catalog = hero?.catalog;
  const [selection, setSelection] = useState<[number, number] | null>(null);
  const pair = catalog && (selection && selection.every(i => catalog.models[i]) ? selection : initialPair(catalog.models));
  const [readyModuleId, setReadyModuleId] = useState<number | null>(null);
  const [navigation, setNavigation] = useState({ anchor: "", request: 0 });
  const [seenBlockIndexes, setSeenBlockIndexes] = useState(() => serverSeen ? new Set(serverSeen) : restoreTopics(blocks.length, initialProgressPct));
  const contentTopRef = useRef<HTMLDivElement>(null);
  const [savedProgress, setSavedProgress] = useState({ moduleId, pct: initialProgressPct });
  const savedProgressPct = savedProgress.moduleId === moduleId ? savedProgress.pct : initialProgressPct;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [retrySave, setRetrySave] = useState(0);
  const [richPermalinkStatus, setRichPermalinkStatus] = useState("");
  const richPermalinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const richCopiedLink = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => () => {
    if (richPermalinkTimer.current) clearTimeout(richPermalinkTimer.current);
  }, []);

  function handleContentClick(event: React.MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const picked = event.target instanceof Element
      ? event.target.closest<HTMLElement>("[data-compare-product]")?.dataset : undefined;
    if (picked?.compareProduct && catalog && pair) {
      const index = catalog.models.findIndex(model => model.anchor === picked.compareProduct);
      const other = catalog.models.findIndex(model => model.anchor === picked.compareWith);
      if (index >= 0) setSelection(other >= 0 && other !== index ? [index, other] : selectFirstModel(pair, index));
      return;
    }
    const preview = event.target instanceof Element ? event.target.closest("[data-photo-preview]") : null;
    const image = preview instanceof HTMLImageElement ? preview : preview?.querySelector("img");
    if (image?.src) {
      const original = image.dataset.lessonPhoto;
      setPhoto({ src: original?.startsWith("/materials/") ? original : image.src, alt: image.alt || "Ілюстрація до матеріалу" });
      return;
    }
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-rich-permalink="true"]') : null;
    const anchor = link?.dataset.materialPermalink;
    if (!link || !anchor || !contentTopRef.current?.contains(link) || !navigator.clipboard?.writeText) return;
    event.preventDefault();
    const url = new URL(window.location.href);
    url.hash = anchor;
    const announce = (message: string) => {
      if (richPermalinkTimer.current) clearTimeout(richPermalinkTimer.current);
      setRichPermalinkStatus(message);
      richPermalinkTimer.current = setTimeout(() => {
        setRichPermalinkStatus("");
        richCopiedLink.current?.removeAttribute("data-copied");
      }, 3000);
    };
    navigator.clipboard.writeText(url.href).then(() => {
      richCopiedLink.current?.removeAttribute("data-copied");
      richCopiedLink.current = link;
      link.dataset.copied = "true";
      announce("Посилання на фрагмент скопійовано");
    }).catch(() => {
      window.location.hash = anchor;
      window.dispatchEvent(new CustomEvent("material:navigate", { detail: { anchor } }));
      announce("Посилання відкрито в адресному рядку");
    });
  }

  useEffect(() => {
    setSaveError(null);
    setIsSaving(false);
  }, [moduleId]);

  useEffect(() => {
    if (!readerId || typeof document === "undefined" || !blocks.length) return;
    function trackVisibleLesson() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", trackVisibleLesson);
      requestJson("/api/lesson-visit", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId }), keepalive: true
      }).then(learningUpdated).catch(() => { /* A saved progress record also restores the lesson. */ });
    }
    document.addEventListener("visibilitychange", trackVisibleLesson);
    trackVisibleLesson();
    return () => document.removeEventListener("visibilitychange", trackVisibleLesson);
  }, [moduleId, readerId, blocks.length]);

  useEffect(() => {
    setReadyModuleId(moduleId);
    if (typeof window === "undefined") return;
    function closeMenu() {
      toolbarRef.current?.querySelectorAll("details[open]").forEach(menu => menu.removeAttribute("open"));
    }
    function onOutsideClick(event: Event) {
      if (event.target instanceof Node && !toolbarRef.current?.contains(event.target)) closeMenu();
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const trigger = toolbarRef.current?.querySelector<HTMLElement>("details[open] summary");
      closeMenu();
      trigger?.focus({ preventScroll: true });
    }
    function followHash(hash: string) {
      let anchor: string;
      try { anchor = decodeURIComponent(hash.replace(/^#/, "")); } catch { return; }
      if (anchor === "resume" && initialProgressPct >= 100) return;
      if (anchor === "resume") {
        let last = "";
        let stored = null;
        try {
          if (cacheKey) {
            last = window.localStorage.getItem(cacheKey + ":position") ?? "";
            stored = window.sessionStorage.getItem(cacheKey);
          }
        } catch { /* The server percentage is enough to restore the first unread topic. */ }
        if (resumeTarget) last = resumeTarget;
        const seen = serverSeen ? new Set(serverSeen) : restoreTopics(blocks.length, initialProgressPct, stored);
        const first = blocks.findIndex((_, index) => !seen.has(index));
        const current = blocks.findIndex((_, index) => {
          const topic = getModuleBlockAnchor(moduleId, index);
          if (seen.has(index)) return false;
          if (last === topic) return true;
          const block = blocks[index];
          if (block.type !== "productCatalog" || !last.startsWith(topic + "-product-")) return false;
          return block.products.some((_, i) => last === getProductAnchor(topic, i));
        });
        anchor = current < 0 ? getModuleBlockAnchor(moduleId, Math.max(first, 0)) : last;
      }
      closeMenu();
      setNavigation((previous) => ({ anchor, request: previous.request + 1 }));
    }
    const onHashChange = () => followHash(window.location.hash);
    const onMaterialNavigate = (event: Event) => {
      const anchor = (event as CustomEvent<{ anchor?: string }>).detail?.anchor;
      if (typeof anchor === "string") followHash(anchor);
    };
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.hash) followHash(url.hash);
    };
    followHash(window.location.hash);
    document.addEventListener("pointerdown", onOutsideClick);
    document.addEventListener("focusin", onOutsideClick);
    document.addEventListener("keydown", onEscape);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    window.addEventListener("material:navigate", onMaterialNavigate);
    document.addEventListener("click", onAnchorClick);
    return () => {
      document.removeEventListener("pointerdown", onOutsideClick);
      document.removeEventListener("focusin", onOutsideClick);
      document.removeEventListener("keydown", onEscape);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
      window.removeEventListener("material:navigate", onMaterialNavigate);
      document.removeEventListener("click", onAnchorClick);
    };
  }, [moduleId, blocks, cacheKey, initialProgressPct, serverSeen, resumeTarget]);

  useEffect(() => {
    if (typeof window === "undefined" || !navigation.anchor || navigation.anchor === "top" || readyModuleId !== moduleId) return;
    let frame = 0;
    let attempts = 0;
    let highlighted: HTMLElement | null = null;
    const reveal = () => {
      const target = document.getElementById(navigation.anchor)
        ?? Array.from(contentTopRef.current?.querySelectorAll<HTMLElement>("[data-material-anchor]") ?? [])
          .find((element) => element.dataset.materialAnchor === navigation.anchor);
      if (!target || !contentTopRef.current?.contains(target)) {
        if (++attempts < 30) frame = window.requestAnimationFrame(reveal);
        return;
      }
      if (target instanceof HTMLDetailsElement) revealDetails(target);
      for (let ancestor = target.parentElement; ancestor && ancestor !== contentTopRef.current; ancestor = ancestor.parentElement) {
        if (ancestor instanceof HTMLDetailsElement) revealDetails(ancestor);
      }
      highlighted = target.hasAttribute("data-product-legacy-anchor") ? target.parentElement : target;
      if (!highlighted) return;
      highlighted.dataset.searchFocus = "true";
      if (!highlighted.hasAttribute("tabindex")) highlighted.setAttribute("tabindex", "-1");
      highlighted.focus({ preventScroll: true });
      const start = highlighted === contentTopRef.current || highlighted.hasAttribute("data-lesson-topic")
        || highlighted.offsetHeight > window.innerHeight * 0.65;
      highlighted.scrollIntoView({ behavior: "instant", block: start ? "start" : "center" });
    };
    frame = window.requestAnimationFrame(reveal);
    return () => {
      window.cancelAnimationFrame(frame);
      if (highlighted) delete highlighted.dataset.searchFocus;
    };
  }, [moduleId, navigation, readyModuleId]);

  useEffect(() => {
    let stored: string | null = null;
    try { if (cacheKey) stored = window.sessionStorage.getItem(cacheKey); } catch { /* Optional cache. */ }
    setSeenBlockIndexes(serverSeen ? new Set(serverSeen) : restoreTopics(blocks.length, initialProgressPct, stored));
  }, [cacheKey, moduleId, blocks.length, initialProgressPct, serverSeen]);

  useEffect(() => {
    if (readyModuleId !== moduleId || !blocks.length) return;
    let lastPosition = resumeTarget ?? "";
    let pending = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = !!cacheKey && !!version && initialProgressPct < 100 && typeof window !== "undefined";
    function flush() {
      clearTimeout(timer);
      if (!pending) return;
      const body = pending;
      const sentPosition = lastPosition;
      pending = "";
      requestJson("/api/lesson-visit", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body, keepalive: true
      }).then(learningUpdated).catch(() => {
        // Retry on the next hide or navigation if no newer position superseded it.
        if (!pending && lastPosition === sentPosition) pending = body;
      });
    }
    function onHide() { if (document.visibilityState === "hidden") flush(); }
    if (sync) {
      window.addEventListener("pagehide", flush);
      document.addEventListener("visibilitychange", onHide);
    }
    const stop = observeLesson(contentTopRef.current, (current, finished) => {
      setActiveTopic(current);
      if (cacheKey && typeof window !== "undefined" && document.visibilityState === "visible" && contentTopRef.current) {
        const line = window.innerHeight * .33;
        const bounds = contentTopRef.current.getBoundingClientRect();
        if (bounds.top <= line && bounds.bottom > line) {
          const topic = getModuleBlockAnchor(moduleId, current);
          const product = document.elementFromPoint(window.innerWidth / 2, line)?.closest("article[data-material-anchor]")?.id;
          const position = product?.startsWith(topic + "-product-") ? product : topic;
          if (position !== lastPosition) {
            lastPosition = position;
            try { window.localStorage.setItem(cacheKey + ":position", position); } catch { /* Storage is optional. */ }
            if (sync) {
              const number = position === topic ? null : Number(position.slice((topic + "-product-").length));
              pending = JSON.stringify({ moduleId, place: { version, count: blocks.length, topic: current + 1, product: number } });
              clearTimeout(timer);
              timer = setTimeout(flush, 550);
            }
          }
        }
      }
      if (!finished.length) return;
      setSeenBlockIndexes(previous => {
        if (finished.every(index => previous.has(index))) return previous;
        return new Set([...previous, ...finished]);
      });
    });
    return () => {
      stop?.();
      if (sync) {
        window.removeEventListener("pagehide", flush);
        document.removeEventListener("visibilitychange", onHide);
        flush();
      }
    };
  }, [readyModuleId, moduleId, blocks.length, cacheKey, version, initialProgressPct, resumeTarget]);

  useEffect(() => {
    if (!cacheKey || readyModuleId !== moduleId) return;
    try { window.sessionStorage.setItem(cacheKey, JSON.stringify([...seenBlockIndexes])); } catch { /* Storage may be disabled. */ }
  }, [cacheKey, readyModuleId, moduleId, seenBlockIndexes]);

  const progressPct = useMemo(() => {
    if (blocks.length === 0 || readyModuleId !== moduleId) return initialProgressPct;
    return Math.max(initialProgressPct, Math.round((seenBlockIndexes.size / blocks.length) * 100));
  }, [blocks.length, seenBlockIndexes, initialProgressPct, readyModuleId, moduleId]);
  const canTakeQuiz = hasQuiz && (hero?.completed || (progressPct >= 100 && savedProgressPct >= 100));

  useEffect(() => {
    if (preview || readyModuleId !== moduleId || progressPct <= initialProgressPct || progressPct <= savedProgressPct) return;
    let active = true;
    // Start the write immediately so leaving a short section cannot cancel it.
    // The server serializes writes and preserves the highest saved percentage.
    setIsSaving(true);
    setSaveError(null);
    const topics = version ? { version, count: blocks.length, seen: [...seenBlockIndexes] } : undefined;
    requestJson<{ progress: { progressPct: number }; seen?: number[] }>("/api/progress", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ moduleId, progressPct, topics }), keepalive: true
    }).then(({ progress, seen }) => {
      learningUpdated();
      if (!active) return;
      if (seen && progress.progressPct > progressPct) {
        setSeenBlockIndexes(previous => new Set([...previous, ...seen]));
      }
      setSavedProgress((previous) => ({ moduleId, pct: previous.moduleId === moduleId ? Math.max(previous.pct, progress.progressPct) : progress.progressPct }));
      if (progress.progressPct >= 100 && initialProgressPct < 100) router.refresh();
    }).catch((error: unknown) => {
      if (active) setSaveError(getRequestError(error, "Не вдалося зберегти прогрес"));
    }).finally(() => { if (active) setIsSaving(false); });

    return () => { active = false; };
  }, [preview, moduleId, progressPct, initialProgressPct, router, retrySave, readyModuleId, savedProgressPct, version, blocks.length, seenBlockIndexes]);

  const firstUnread = blocks.findIndex((_, index) => !seenBlockIndexes.has(index));
  const resume = firstUnread >= 0 && (progressPct > 0 || !!resumeTarget) && progressPct < 100;
  const contentId = `module-${moduleId}-content`;
  const viewer = (
    <section className={styles.viewer} aria-label="Навчальний матеріал" onClick={handleContentClick}>
      {photo && <PhotoDialog photo={photo} onClose={() => setPhoto(null)} />}
      <span role="status" aria-live="polite" aria-atomic="true" className={richPermalinkStatus ? styles.permalinkStatus : "sr-only"}>{richPermalinkStatus}</span>
      {blocks.length > 0 && <aside className={styles.toolbar} ref={toolbarRef} aria-label="Навігація уроком">
        <div className={styles.toolbarRow}>
          <details name={contentId}>
            <summary className="focus-ring">
              <List size={17} aria-hidden="true" /> Зміст <ChevronDown size={14} aria-hidden="true" />
            </summary>
            <nav className={styles.popover} aria-label="Зміст уроку">
              <a className="focus-ring" href="#top">
                <ArrowUp size={16} className={styles.topicNumber} aria-hidden="true" /> На початок сторінки
              </a>
              <ol>
                {blocks.map((block, index) => (
                  <li key={index}>
                    <a className="focus-ring" href={`#${getModuleBlockAnchor(moduleId, index)}`}
                      aria-current={index === activeTopic ? "step" : undefined}>
                      <span className={styles.topicNumber}>{seenBlockIndexes.has(index)
                        ? <><CheckCircle2 size={15} aria-hidden="true" /><span className="sr-only">Переглянуто</span></>
                        : String(index + 1).padStart(2, "0")}</span>
                      {block.title}
                    </a>
                  </li>
                ))}
              </ol>
              {learningGuide && <LearningGuideLinks guide={learningGuide} moduleId={moduleId} />}
            </nav>
          </details>
          <span className={styles.currentTopic} key={activeTopic}>
            <span className={styles.position}>{activeTopic + 1} / {blocks.length}</span>
            <span className={styles.topicCaption}>{blocks[activeTopic]?.title}</span>
          </span>
          <SaveButton compact anchor={getModuleBlockAnchor(moduleId, activeTopic)} title={blocks[activeTopic]?.title} />
          {hasCatalog && <CatalogSearch blocks={blocks} moduleId={moduleId} />}
          {blocks.length > 1 && <nav className={styles.topicSteps} aria-label="Перехід між темами">
            {[-1, 1].map(direction => {
              const target = activeTopic + direction;
              const Icon = direction < 0 ? ChevronLeft : ChevronRight;
              const label = direction < 0 ? "Попередня тема" : "Наступна тема";
              return blocks[target] ? (
                <a key={direction} href={`#${getModuleBlockAnchor(moduleId, target)}`} className="focus-ring"
                  title={blocks[target].title} aria-label={`${label} — ${blocks[target].title}`}>
                  <Icon size={17} aria-hidden="true" />
                </a>
              ) : <span key={direction} aria-hidden="true"><Icon size={17} /></span>;
            })}
          </nav>}
          <span className={styles.percent}>{progressPct}%</span>
        </div>
        <div className={styles.track} role="progressbar" aria-label="Переглянутий матеріал"
          aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
          {blocks.map((_, index) => <div key={index} data-read={seenBlockIndexes.has(index)}
            data-current={index === activeTopic} />)}
        </div>
      </aside>}

      <div ref={contentTopRef} id={contentId} className={styles.content}>
        {blocks.length === 0 && <p className="py-8 text-slate-400">Навчальні матеріали ще не опубліковані.</p>}
        {blocks.map((block, index) => {
          const anchor = getModuleBlockAnchor(moduleId, index);
          return <Fragment key={anchor}>
            <div id={anchor} tabIndex={-1} data-lesson-topic={index}
              data-material-anchor={anchor} className={styles.topic}>
              <LessonBlock block={block} anchor={anchor}
                note={withPhotoNotes && block.type === "text" ? lessonPhotoNote(block.title, block.html) : undefined}
                guide={learningGuide}
                canCompare={catalog?.catalogId === moduleId}
                examples={index > 0 && catalog?.models}
                requestedAnchor={block.type === "productCatalog" ? navigation.anchor : ""}
                navigationRequest={block.type === "productCatalog" ? navigation.request : 0} />
              {learningGuide && <LearningSourceReferences guide={learningGuide} anchor={anchor} />}
            </div>
            {index === 0 && catalog && pair && (
              <LessonComparison models={catalog.models} catalogId={catalog.catalogId} moduleId={moduleId}
                pair={pair} onChange={setSelection} />
            )}
          </Fragment>;
        })}
        {learningGuide && <div className={styles.guide}>
          <LearningGuideOverview guide={learningGuide} moduleId={moduleId} />
          <LearningGuideResources guide={learningGuide} moduleId={moduleId} />
        </div>}
        {!preview && blocks.length > 0 && <footer className={styles.finish}>
          {saveError ? <div role="alert" className="text-rose-200">
            {saveError}
            <button type="button" onClick={() => setRetrySave(value => value + 1)} disabled={isSaving}
              className="focus-ring ml-2 rounded px-2 py-1 underline disabled:opacity-50">Спробувати ще раз</button>
          </div> : canTakeQuiz ? <>
            <span>Усі теми переглянуто. Перевірте свої знання.</span>
            <a href={`/module/${moduleId}/quiz`} className="focus-ring portal-action">
              Перейти до тесту <ArrowRight size={17} aria-hidden="true" />
            </a>
          </> : firstUnread >= 0 ? <>
            <span>Переглянуто тем · {seenBlockIndexes.size} із {blocks.length}</span>
            <a className="focus-ring portal-secondary" href={`#${getModuleBlockAnchor(moduleId, firstUnread)}`}>
              До пропущеної теми <ArrowRight size={16} aria-hidden="true" />
            </a>
          </> : savedProgressPct >= 100 ? (
            <div className={styles.completedLesson}>
              <div className={styles.completionRow}>
                <div className={styles.completionStatus} role="status">
                  <CheckCircle2 aria-hidden="true" size={40} strokeWidth={1.6} />
                  <div><strong>Урок завершено</strong><span>100% · Прогрес збережено</span></div>
                </div>
                <Link href="/brands" className="focus-ring portal-secondary">Усі матеріали</Link>
              </div>
              {nextLesson && (
                <Link className={`focus-ring ${styles.nextLesson}`} href={`/module/${nextLesson.id}`}>
                  <div className={styles.nextLessonCopy}>
                    <span>{nextLesson.progress ? "Продовжити читання" : "Наступний урок"} · {nextLesson.minutes} хв</span>
                    <h2>{nextLesson.title}</h2>
                    <span className={styles.nextAction}>
                      {nextLesson.progress ? `Продовжити з ${nextLesson.progress}%` : "Відкрити урок"}
                      <ArrowRight size={17} aria-hidden="true" />
                    </span>
                  </div>
                  {nextLesson.artwork}
                </Link>
              )}
            </div>
          ) : <span role="status">Зберігаємо прогрес…</span>}
        </footer>}
      </div>
    </section>
  );

  if (!hero) return viewer;

  return (
    <>
      <section className={`card collection-hero module-hero ${styles.cover}`}>
        <div>
          {hero.details}
          <div className="lesson-progress">
            <span>{!hasQuiz && savedProgressPct >= 100 ? "Завершено" : progressPct > initialProgressPct ? "Переглянуто" : hero.initialStatus}</span>
            <div className="progress-track" role="progressbar" aria-label="Переглянуто матеріалу"
              aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="progress-fill" style={{ width: progressPct + "%" }} />
            </div>
            <strong>{progressPct}%</strong>
          </div>
          <div className="lesson-actions">
            <a href={resume ? `#${progressPct === initialProgressPct && resumeTarget ? resumeTarget : getModuleBlockAnchor(moduleId, firstUnread)}` : `#${contentId}`} className={canTakeQuiz ? "focus-ring portal-secondary" : "focus-ring portal-action"}>
              {resume ? "Продовжити читання" : "До матеріалу"} <ArrowDown size={17} aria-hidden="true" />
            </a>
            <SaveButton />
            {catalog && <a href="#compare-models" className={`focus-ring ${styles.compareLink}`}>
              <Columns2 size={17} aria-hidden="true" />Порівняти моделі
            </a>}
            {canTakeQuiz && (
              <Link href={`/module/${moduleId}/quiz`} className="focus-ring portal-action">
                Перейти до тесту <ArrowRight size={17} aria-hidden="true" />
              </Link>
            )}
            {hasQuiz && !canTakeQuiz && (
              <span>{progressPct < 100 ? "Тест відкриється після перегляду всіх тем." : "Тест відкриється після збереження прогресу."}</span>
            )}
          </div>
          {hero.result}
        </div>
        {hero.artwork ?? (catalog && pair && (
          <LessonGallery models={catalog.models} index={pair[0]}
            select={index => setSelection(selectFirstModel(pair, index))}
            enlarge={model => setPhoto({ src: model.image, alt: model.title })} />
        ))}
      </section>
      {viewer}
    </>
  );
}
