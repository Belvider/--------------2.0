import { getAdminPortalPages } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { quizzesEnabled } from "@/lib/lesson-mode";
import { getActivityDay } from "@/lib/activity-days";
import { summarizeTeamLearning, type AdminUserRow } from "@/lib/admin-team";

const userFields = {
  id: true, name: true, email: true, role: true, department: true, position: true,
  store: true, isActive: true, createdAt: true,
  _count: { select: { progresses: true, attempts: quizzesEnabled } }
} as const;

async function fetchUsers(team: boolean): Promise<AdminUserRow[]> {
  const orderBy = { name: "asc" } as const;
  if (!team) return prisma.user.findMany({ orderBy, select: userFields });

  const today = getActivityDay();
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      orderBy,
      select: {
        ...userFields,
        telegramUsername: true,
        avatarUrl: true,
        progresses: {
          where: { module: { isPublished: true } },
          select: { moduleId: true, status: true, progressPct: true, lastSeenAt: true }
        }
      }
    }),
    prisma.module.count({ where: { isPublished: true } })
  ]);
  return users.map(({ progresses, ...user }) => ({
    ...user,
    learning: summarizeTeamLearning(progresses, total, today)
  }));
}

type Section = "users" | "assignments" | "content" | "reports" | "audit";
export async function fetchAdminConsoleData(section?: Section) {
  const needUsers = !section || section === "users" || section === "assignments";
  const needCatalog = section !== "users" && section !== "audit";
  const needPages = !section || section === "content";
  const [users, brandsRaw, portalPages] = await Promise.all([
    needUsers ? fetchUsers(section === "users") : [],
    needCatalog ? prisma.brand.findMany({
      // Academy lessons belong in the module search but are not public brands.
      where: section === "content" ? {} : { slug: { notIn: ["pineapple-academy"] } },
      orderBy: { sortOrder: "asc" },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          include: {
            _count: { select: { modules: true } },
            modules: {
              orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
              select: {
                id: true,
                title: true,
                description: true,
                durationMin: true,
                sortOrder: true,
                isPublished: true,
                createdAt: true
              }
            }
          }
        }
      }
    }) : [],
    needPages ? getAdminPortalPages() : []
  ]);

  const brandRows = brandsRaw.map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    logoUrl: brand.logoUrl,
    description: brand.description,
    sortOrder: brand.sortOrder,
    categoryCount: brand.categories.length,
    moduleCount: brand.categories.reduce(
      (sum: number, cat: { _count: { modules: number } }) => sum + cat._count.modules,
      0
    ),
    categories: brand.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      modulesCount: cat._count.modules,
      modules: cat.modules.map((learningModule) => ({
        ...learningModule,
        createdAt: learningModule.createdAt.toISOString()
      }))
    }))
  }));

  return {
    users: users.map((u) => ({ ...u, createdAt: new Date(u.createdAt).toISOString() })),
    brandRows,
    portalPages
  };
}
