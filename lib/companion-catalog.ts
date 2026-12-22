import { getOtherPublishedLessons } from "@/lib/queries";
import { parseModuleContentBlocks } from "@/lib/module-content";
import { lessonCatalog } from "@/lib/lesson-comparison";

export async function companionCatalog(categoryId: number, moduleId: number) {
  const related = await getOtherPublishedLessons(categoryId, moduleId);
  for (const other of related) {
    const blocks = parseModuleContentBlocks(other.contentBlocks);
    const catalog = lessonCatalog(other.id, blocks);
    if (catalog.models.length >= 2) return catalog;
  }
  return null;
}
