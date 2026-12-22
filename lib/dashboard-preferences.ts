import { z } from "zod";

export const showcaseKey = "home_showcase_v1";

export const showcaseSchema = z.object({
  includeDevices: z.boolean(),
  slides: z.array(z.object({
    moduleId: z.number().int().positive().max(2147483647),
    title: z.string().trim().min(2).max(54),
    copy: z.string().trim().min(2).max(155),
    image: z.string().trim().max(500).refine(value => !value || (
      /^\/(?:materials|uploads|api\/uploads)\/[\p{L}\d _./%-]+\.(?:jpe?g|png|webp|avif|gif)$/iu.test(value) &&
      !/(?:\.\.|%2e|%2f|%5c)/i.test(value)
    ))
  })).max(4)
});
export type Showcase = z.infer<typeof showcaseSchema>;

export function parseShowcase(value: unknown): Showcase {
  const result = showcaseSchema.safeParse(value);
  return result.success ? result.data : { includeDevices: true, slides: [] };
}

export const savedItemSchema = z.object({
  moduleId: z.number().int().positive().max(2147483647),
  anchor: z.string().max(135),
  title: z.string().trim().max(240)
}).refine(({ moduleId, anchor, title }) => anchor === "" || (
  !!title && anchor.startsWith(`module-${moduleId}-`) &&
  /^module-\d+-topic-[1-9]\d*(?:-product-[1-9]\d*(?:-(?:spec|highlight|color|summary)-[1-9]\d*)?|-fact-[1-9]\d*)?$/.test(anchor)
));
export type SavedItem = z.infer<typeof savedItemSchema>;
export type SavedLesson = SavedItem & { lesson: string; brand: string };
export function lastVisitKey(userId: string) {
  return "home_last_visit_v1:" + encodeURIComponent(userId);
}
export function personalPrefix(userId: string) {
  return "home_saved_v1:" + encodeURIComponent(userId) + ":";
}
export function savedKey(userId: string, item: SavedItem) {
  return personalPrefix(userId) + item.moduleId + ":" + item.anchor;
}

type Lesson = { id: number; title: string; category: { name: string; brand: { name: string } } };
export function dashboardPreferences(rows: { key: string; value: unknown }[], published: Map<number, Lesson>, userId: string) {
  const saved: SavedLesson[] = [];
  const prefix = personalPrefix(userId);
  for (const row of rows) {
    if (!row.key.startsWith(prefix)) continue;
    const parsed = savedItemSchema.safeParse(row.value);
    if (!parsed.success || row.key !== savedKey(userId, parsed.data)) continue;
    const moduleItem = published.get(parsed.data.moduleId);
    if (!moduleItem) continue;
    saved.push({ ...parsed.data, lesson: moduleItem.title, brand: moduleItem.category.brand.name });
  }

  const config = parseShowcase(rows.find(item => item.key === showcaseKey)?.value);
  const slides = config.slides.flatMap(slide => {
    const lesson = published.get(slide.moduleId);
    return lesson ? [{ ...slide, lesson: lesson.title, brand: lesson.category.brand.name, category: lesson.category.name }] : [];
  });
  const apple = Array.from(published.values()).filter(item => item.category.brand.name === "Apple");
  const devices = ["iPhone", "iPhone", "AirPods", "Apple Watch"].map((name, index) => {
    const matches = apple.filter(item => item.category.name === name);
    return (matches[index === 1 ? 1 : 0] ?? matches[0])?.id ?? null;
  });
  return { saved, showcase: { includeDevices: config.includeDevices, slides, devices } };
}
export type HomeShowcase = ReturnType<typeof dashboardPreferences>["showcase"];
