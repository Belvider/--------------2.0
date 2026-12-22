import type { ModuleContentBlock } from "./module-content";
import { getModuleBlockAnchor, getProductAnchor } from "./content-anchors";

export type LessonModel = {
  title: string;
  image: string;
  anchor: string;
  overview: string[];
  feature?: string;
};

export function lessonModels(moduleId: number, blocks: ModuleContentBlock[]): LessonModel[] {
  return blocks.flatMap((block, topic) => {
    if (block.type !== "productCatalog") return [];
    const prefix = getModuleBlockAnchor(moduleId, topic);
    return block.products.flatMap((product, index) => {
      const photo = product.colors.find(color => color.default) ?? product.colors[0];
      if (!photo?.imageUrl) return [];
      return [{
        title: product.title,
        image: photo.imageUrl,
        anchor: getProductAnchor(prefix, index),
        overview: product.overview,
        feature: product.summary || product.highlights.find(line => !product.overview.includes(line))
      }];
    });
  });
}

export function lessonCatalog(catalogId: number, blocks: ModuleContentBlock[]) {
  const firstCatalog = blocks.findIndex(block => block.type === "productCatalog" && block.products.length);
  const productCount = blocks.reduce((count, block) => count + (block.type === "productCatalog" ? block.products.length : 0), 0);
  return { catalogId, models: lessonModels(catalogId, blocks), firstCatalog, productCount };
}

export function initialPair(models: LessonModel[]): [number, number] {
  const pro = models.findIndex(m => /^iPhone 18 Pro\b/i.test(m.title));
  const duo = models.findIndex(m => /^iPhone Duo\b/i.test(m.title));
  if (pro >= 0 && duo >= 0) return [pro, duo];
  return [models.length - 2, models.length - 1];
}

// A selection made in the gallery or the catalog always becomes the first
// column. If it is already on the right, keep both models by swapping sides.
export function selectFirstModel(pair: [number, number], index: number): [number, number] {
  if (pair[0] === index) return pair;
  return [index, pair[1] === index ? pair[0] : pair[1]];
}

export function parseOverviewItem(item: string) {
  const colon = item.indexOf(":");
  return colon < 0
    ? { label: "", value: item }
    : { label: item.slice(0, colon).trim(), value: item.slice(colon + 1).trim() };
}

// Match named fields only. The same position in two lists can refer to
// entirely different specifications. Never infer a missing feature.
function fields(model: LessonModel) {
  const result = new Map<string, { label: string; value: string }>();
  const description: string[] = [];
  for (const item of model.overview) {
    const { label, value } = parseOverviewItem(item);
    const key = label.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ");
    if (!key || !value) {
      description.push(item);
      continue;
    }
    const previous = result.get(key);
    if (previous) previous.value += " · " + value;
    else result.set(key, { label, value });
  }
  if (description.length) result.set("", { label: "З опису", value: description.join(" · ") });
  return result;
}

export function compareModels(a: LessonModel, b: LessonModel) {
  const left = fields(a);
  const right = fields(b);
  const keys = new Set([...left.keys(), ...right.keys()]);
  const rows = Array.from(keys, key => ({
    label: (left.get(key) ?? right.get(key))!.label,
    left: left.get(key)?.value, right: right.get(key)?.value
  }));
  const common = rows.filter(row => row.left && row.right);
  const rest = rows.filter(row => !row.left || !row.right);
  if (a.feature && b.feature && !keys.has("особливості")) {
    common.push({ label: "Особливості", left: a.feature, right: b.feature });
  }
  return [...common, ...rest];
}
