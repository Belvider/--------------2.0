import DOMPurify from "dompurify";
import type { ModuleContentBlock } from "@/lib/module-content";

export type LessonDraft = {
  moduleId: number;
  categoryId: number;
  title: string;
  description: string;
  duration: number;
  category: string;
  brand: string;
  academy: boolean;
  blocks: ModuleContentBlock[];
};

const calculator = "<!-- power-station-calculator -->";
const marker = '<span data-lesson-calculator="true" contenteditable="false">Калькулятор станції</span>';

// Keep the calculator position while filtering pasted markup in the browser.
export function draftHtml(source: string, visual = false) {
  const safe = DOMPurify.sanitize(source.replaceAll(calculator, marker), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "template", "object", "embed"],
    FORBID_ATTR: ["style", "srcset"],
    ADD_ATTR: ["target", "contenteditable"]
  });
  return visual ? safe : safe.replaceAll(marker, calculator);
}

export function mediaAddress(value: string) {
  const url = value.trim();
  if (/^\/(?![\\/])/.test(url)) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : "";
  } catch { return ""; }
}

export function previewBlocks(blocks: ModuleContentBlock[]): ModuleContentBlock[] {
  return blocks.map(block => {
    if (block.type === "text") return { ...block, html: draftHtml(block.html) };
    if (block.type === "productCatalog") return { ...block, products: block.products.map(product => ({
      ...product, colors: product.colors.map(color => ({ ...color, imageUrl: mediaAddress(color.imageUrl) }))
    })) };
    if ("url" in block) return { ...block, url: mediaAddress(block.url) };
    return block;
  });
}
