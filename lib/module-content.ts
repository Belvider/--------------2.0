import { quizzesEnabled } from "@/lib/lesson-mode";
import type { LearningGuide } from "./learning-guide";

export type ModuleBlockType = "video" | "pdf" | "text" | "image" | "facts" | "productCatalog";

export type ModuleCatalogColor = {
  label: string;
  imageUrl: string;
  caption: string;
  default?: boolean;
};

export type ModuleCatalogProduct = {
  slug: string;
  title: string;
  family?: string;
  variantType?: "model";
  summary?: string;
  overview: string[];
  highlights: string[];
  colors: ModuleCatalogColor[];
};

type BaseBlock = {
  type: ModuleBlockType;
  title: string;
  learningGuide?: LearningGuide;
};

export type VideoBlock = BaseBlock & {
  type: "video";
  provider?: string;
  url: string;
};

export type PdfBlock = BaseBlock & {
  type: "pdf";
  url: string;
};

export type TextBlock = BaseBlock & {
  type: "text";
  html: string;
};

export type ImageBlock = BaseBlock & {
  type: "image";
  url: string;
  caption?: string;
};

export type FactsBlock = BaseBlock & {
  type: "facts";
  items: string[];
};

export type ProductCatalogBlock = BaseBlock & {
  type: "productCatalog";
  products: ModuleCatalogProduct[];
};

export type ModuleContentBlock =
  | VideoBlock
  | PdfBlock
  | TextBlock
  | ImageBlock
  | FactsBlock
  | ProductCatalogBlock;

const VALID_BLOCK_TYPES: ModuleBlockType[] = ["video", "pdf", "text", "image", "facts", "productCatalog"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseModuleContentBlocks(value: unknown): ModuleContentBlock[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!isRecord(item)) {
      return [];
    }

    if (typeof item.type !== "string" || !VALID_BLOCK_TYPES.includes(item.type as ModuleBlockType)) {
      return [];
    }

    if (typeof item.title !== "string") {
      return [];
    }

    return [item as ModuleContentBlock];
  });
}

// Adapt the labels shown to readers and in search only. Admin edits and
// exports must still use the unmodified source blocks.
export function getReadingBlocks(value: unknown) {
  const blocks = parseModuleContentBlocks(value);
  if (quizzesEnabled) return blocks;
  return blocks.map(block => {
    if (block.type !== "text") return block;
    return {
      ...block,
      title: block.title === "Самоперевірка та додаткові матеріали" ? "Підсумки та додаткові матеріали" : block.title,
      html: block.html.replace("Перевірте себе перед тестом", "Питання для обговорення")
    };
  });
}
