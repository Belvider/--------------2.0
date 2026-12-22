"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { getModuleBlockAnchor, getProductAnchor, getProductDetailAnchor } from "@/lib/content-anchors";
import type { ModuleContentBlock } from "@/lib/module-content";
import styles from "./ModuleViewer.module.css";

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");

export function CatalogSearch({ blocks, moduleId }: { blocks: ModuleContentBlock[]; moduleId: number }) {
  const [query, setQuery] = useState("");
  const products = useMemo(() => blocks.flatMap((block, index) => {
    if (block.type !== "productCatalog") return [];
    const topic = getModuleBlockAnchor(moduleId, index);
    return block.products.map((product, position) => {
      const anchor = getProductAnchor(topic, position);
      const entries = [
        { text: product.title, anchor },
        { text: product.family, anchor },
        { text: product.summary, anchor: getProductDetailAnchor(anchor, "summary") },
        ...product.colors.map((color, i) => ({
          text: color.label, anchor: getProductDetailAnchor(anchor, "color", i)
        })),
        ...product.overview.map((text, i) => ({ text, anchor: getProductDetailAnchor(anchor, "spec", i) })),
        ...product.highlights.map((text, i) => ({ text, anchor: getProductDetailAnchor(anchor, "highlight", i) }))
      ];
      return { product, entries, anchor };
    });
  }), [blocks, moduleId]);
  const term = normalize(query);
  const matches = products.flatMap(({ product, entries, anchor }) => {
    const match = entries.find(entry => entry.text && normalize(entry.text).includes(term));
    if (!match) return [];
    return [{ product, anchor, match, titleMatch: match.text === product.title }];
  }).sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch));

  const links = matches.map(({ product, anchor, match, titleMatch }) => (
    <li key={anchor}>
      <a className="focus-ring" href={match.anchor === anchor ? `#${product.slug}` : `#${match.anchor}`}>
        <span>{product.title}</span>
        {!titleMatch && <small>{match.text}</small>}
      </a>
    </li>
  ));

  return <details name={`module-${moduleId}-content`} className={styles.catalogSearch} onToggle={event => {
    if (event.currentTarget.open) event.currentTarget.querySelector("input")?.focus({ preventScroll: true });
  }}>
    <summary className="focus-ring" aria-label="Знайти модель">
      <Search size={16} aria-hidden="true" /><span>Моделі</span>
    </summary>
    <div className={styles.popover}>
      <input type="search" className="focus-ring"
        onKeyDown={event => {
          if (event.key === "Enter") event.currentTarget.parentElement?.querySelector("a")?.click();
        }} value={query} onChange={event => setQuery(event.target.value)}
        aria-label="Назва моделі, колір або характеристика" placeholder="Модель, колір або характеристика" />
      <p role="status">{matches.length ? `Знайдено моделей · ${matches.length}` : "Збігів немає. Спробуйте коротший запит."}</p>
      <ul>{links}</ul>
    </div>
  </details>;
}
