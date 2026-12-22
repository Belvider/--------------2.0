"use client";

import { useState, type CSSProperties } from "react";
import { Plus } from "lucide-react";
import { detailTransform, type lessons } from "@/lib/product-lessons";
import { ProductPhoto } from "@/components/ProductPhoto";
import { LightSweep } from "@/components/LightSweep";
import styles from "./ModuleArtwork.module.css";

export function InteractiveProduct({ product }: { product: (typeof lessons)[number] }) {
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<number | null>(null);
  const finish = product.finishes[index];
  const detail = selection === null ? null : product.parts[selection];

  return (
    <div className={styles.stage} data-hero-art="" data-zoomed={!!detail} style={{ "--light": finish.light } as CSSProperties}
      onKeyDown={event => { if (event.key === "Escape") setSelection(null); }}>
      <LightSweep />
      <div className={styles.frame}>
        <div className={styles.viewport}>
          <div className={styles.zoom} style={{ transform: detail ? detailTransform(detail) : undefined }}>
            <ProductPhoto item={product} finish={finish} priority sizes="(max-width: 600px) 440px, 760px" />
          </div>
        </div>
        {product.parts.map((part, i) => {
          const open = i === selection;
          return (
            <button type="button" key={part.name} className={`focus-ring ${styles.point}`}
              aria-expanded={open} aria-controls="dashboard-tip" disabled={!!detail && !open}
              aria-label={open ? "Показати весь пристрій" : "Роздивитися деталь — " + part.name}
              style={open ? { left: "91%", top: "13%" } : { left: part.x / 6 + "%", top: part.y / 4 + "%" }}
              onClick={() => setSelection(open ? null : i)}>
              <Plus size={18} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className={styles.finishes} role="group" aria-label={`Колір ${product.name}`}>
        {product.finishes.map((option, i) => (
          <button key={option.image} type="button" aria-label={option.name} title={option.name}
            aria-pressed={i === index} onClick={() => setIndex(i)} className="focus-ring">
            <span style={{ backgroundColor: option.color }} />
          </button>
        ))}
      </div>
      <div className={styles.tip} aria-live="polite" aria-atomic="true" id="dashboard-tip">
        {detail && <><strong>{detail.name}</strong><p>{detail.tip}</p></>}
      </div>
    </div>
  );
}
