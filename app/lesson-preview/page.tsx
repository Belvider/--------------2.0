import { requireAdminPageUser } from "@/lib/guards";
import { companionCatalog } from "@/lib/companion-catalog";
import { LessonPreview } from "./LessonPreview";

export const metadata = { title: "Перегляд уроку", robots: { index: false, follow: false } };

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ category?: string; module?: string }> }) {
  await requireAdminPageUser();
  const params = await searchParams;
  const ids = [Number(params.category), Number(params.module)];
  const related = ids.every(id => Number.isSafeInteger(id) && id > 0 && id <= 2147483647)
    ? await companionCatalog(ids[0], ids[1]) : null;
  return <LessonPreview related={related} />;
}
