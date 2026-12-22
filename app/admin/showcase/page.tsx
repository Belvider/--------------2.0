import { requireAdminPageUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { parseShowcase, showcaseKey } from "@/lib/dashboard-preferences";
import { ShowcaseEditor } from "@/components/admin/ShowcaseEditor";

export default async function ShowcasePage() {
  await requireAdminPageUser();
  const [setting, modules] = await Promise.all([
    prisma.appSetting.findUnique({ where: { key: showcaseKey }, select: { value: true } }),
    prisma.module.findMany({
      where: { isPublished: true }, orderBy: { title: "asc" },
      select: { id: true, title: true, category: { select: { brand: { select: { name: true } } } } }
    })
  ]);
  return <ShowcaseEditor initial={parseShowcase(setting?.value)}
    lessons={modules.map(m => ({ id: m.id, label: m.category.brand.name + " · " + m.title }))} />;
}
