import { quizzesEnabled, readingStatus, completedFilter } from "@/lib/lesson-mode";
import { readingKey, readingPrefix, readState, resumePlace } from "@/lib/reading-state";
import { nextReadingLesson } from "@/lib/lesson-reading";
import { AssignmentTargetType, ProgressStatus } from "@prisma/client";
import {
  getPortalPageSettingKey,
  parsePortalPageContent,
  portalPageMeta,
  portalPageSlugs,
  type PortalPageSlug
} from "@/lib/portal-pages";
import { prisma } from "@/lib/prisma";
import { getActivityDay, getActivityStreak, shiftActivityDay } from "@/lib/activity-days";
import { dashboardPreferences, lastVisitKey, personalPrefix, showcaseKey } from "@/lib/dashboard-preferences";
import { getBestModuleScores, getQuizStatistics } from "@/lib/learning-statistics";
import { buildLearningOverview, readingProgress, viewedPercentage } from "@/lib/learning-overview";

export async function getPortalPageContent(slug: PortalPageSlug) {
  const setting = await prisma.appSetting.findUnique({
    where: {
      key: getPortalPageSettingKey(slug)
    }
  });

  return parsePortalPageContent(slug, setting?.value);
}

export async function getPortalModuleMapping(): Promise<Record<string, number>> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: "portal_module_mapping" }
  });
  if (!setting?.value || typeof setting.value !== "object") return {};
  return setting.value as Record<string, number>;
}

export async function getAdminPortalPages() {
  const settings = await prisma.appSetting.findMany({
    where: {
      key: {
        in: portalPageSlugs.map((slug) => getPortalPageSettingKey(slug))
      }
    }
  });

  const settingsMap = new Map(settings.map((item) => [item.key, item.value]));

  return portalPageSlugs.map((slug) => {
    const content = parsePortalPageContent(slug, settingsMap.get(getPortalPageSettingKey(slug)));

    return {
      slug,
      path: portalPageMeta[slug].route,
      adminLabel: portalPageMeta[slug].adminLabel,
      description: portalPageMeta[slug].description,
      content
    };
  });
}

type AdminAuditFilters = {
  action?: string;
  targetType?: string;
  query?: string;
  take?: number;
};

const ASSIGNMENT_DUE_SOON_DAYS = 7;

type ResolvedUserAssignment = {
  id: number;
  moduleId: number;
  title: string;
  description: string;
  durationMin: number;
  dueAt: Date | null;
  required: boolean;
  note: string | null;
  targetType: AssignmentTargetType;
  assignedByName: string;
  brand: {
    name: string;
    slug: string;
  };
  category: {
    name: string;
    slug: string;
  };
  progress: {
    status: ProgressStatus;
    progressPct: number;
    completedAt: Date | null;
  };
  isCompleted: boolean;
  isOverdue: boolean;
  isDueSoon: boolean;
};

type AssignmentSummary = {
  total: number;
  required: number;
  completed: number;
  open: number;
  overdue: number;
  dueSoon: number;
};

function compareDatesAsc(a: Date | null, b: Date | null) {
  if (a && b) {
    return a.getTime() - b.getTime();
  }

  if (a) {
    return -1;
  }

  if (b) {
    return 1;
  }

  return 0;
}

function summarizeAssignments(assignments: ResolvedUserAssignment[]): AssignmentSummary {
  return assignments.reduce<AssignmentSummary>(
    (summary, assignment) => {
      summary.total += 1;
      if (assignment.required) summary.required += 1;
      if (assignment.isCompleted) {
        summary.completed += 1;
      } else {
        summary.open += 1;
      }
      if (assignment.isOverdue) summary.overdue += 1;
      if (assignment.isDueSoon) summary.dueSoon += 1;
      return summary;
    },
    {
      total: 0,
      required: 0,
      completed: 0,
      open: 0,
      overdue: 0,
      dueSoon: 0
    }
  );
}

async function getResolvedAssignmentsForUser(userId: string, department?: string) {
  const userDepartment =
    department ??
    (await prisma.user.findUnique({
      where: { id: userId },
      select: { department: true }
    }))?.department ??
    "";

  const assignments = await prisma.learningAssignment.findMany({
    where: {
      isActive: true,
      module: {
        isPublished: true
      },
      OR: [
        {
          targetType: AssignmentTargetType.USER,
          userId
        },
        ...(userDepartment
          ? [
              {
                targetType: AssignmentTargetType.DEPARTMENT,
                department: userDepartment
              }
            ]
          : [])
      ]
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      assignedBy: {
        select: {
          id: true,
          name: true,
          role: true
        }
      },
      module: {
        select: {
          title: true,
          description: true,
          durationMin: true,
          category: {
            select: {
              name: true,
              slug: true,
              brand: { select: { name: true, slug: true } }
            }
          }
        }
      }
    }
  });

  if (assignments.length === 0) {
    return {
      assignments: [] as ResolvedUserAssignment[],
      summary: summarizeAssignments([])
    };
  }

  const prioritizedAssignments = [...assignments].sort((left, right) => {
    const targetPriority = (right.targetType === AssignmentTargetType.USER ? 1 : 0) - (left.targetType === AssignmentTargetType.USER ? 1 : 0);
    if (targetPriority !== 0) {
      return targetPriority;
    }

    const dueDiff = compareDatesAsc(left.dueAt, right.dueAt);
    if (dueDiff !== 0) {
      return dueDiff;
    }

    return right.createdAt.getTime() - left.createdAt.getTime();
  });

  const uniqueAssignments = new Map<number, (typeof assignments)[number]>();

  for (const assignment of prioritizedAssignments) {
    if (!uniqueAssignments.has(assignment.moduleId)) {
      uniqueAssignments.set(assignment.moduleId, assignment);
    }
  }

  const moduleIds = [...uniqueAssignments.keys()];

  const [progresses, certificates] = await Promise.all([
    prisma.userProgress.findMany({
      where: {
        userId,
        moduleId: {
          in: moduleIds
        }
      },
      select: {
        moduleId: true,
        status: true,
        progressPct: true,
        lastSeenAt: true,
        completedAt: true
      }
    }),
    prisma.certificate.findMany({
      where: {
        userId,
        moduleId: {
          in: moduleIds
        }
      },
      select: {
        moduleId: true,
        issuedAt: true
      }
    })
  ]);

  const progressMap = new Map(progresses.map((progress) => [progress.moduleId, readingStatus(progress)]));
  const certificateMap = new Map(certificates.map((certificate) => [certificate.moduleId, certificate]));
  const now = new Date();
  const dueSoonLimit = new Date(now.getTime() + ASSIGNMENT_DUE_SOON_DAYS * 24 * 60 * 60 * 1000);

  const resolvedAssignments = [...uniqueAssignments.values()]
    .map<ResolvedUserAssignment>((assignment) => {
      const progress = progressMap.get(assignment.moduleId);
      const certificate = certificateMap.get(assignment.moduleId);
      const status = progress?.status ?? (certificate ? ProgressStatus.COMPLETED : ProgressStatus.NOT_STARTED);
      const progressPct = progress?.progressPct ?? (status === ProgressStatus.COMPLETED ? 100 : 0);
      const completedAt = progress?.completedAt ?? certificate?.issuedAt ?? null;
      const isCompleted = status === ProgressStatus.COMPLETED;
      const isOverdue = Boolean(assignment.dueAt && assignment.dueAt < now && !isCompleted);
      const isDueSoon = Boolean(
        assignment.dueAt &&
          assignment.dueAt >= now &&
          assignment.dueAt <= dueSoonLimit &&
          !isCompleted
      );

      return {
        id: assignment.id,
        moduleId: assignment.moduleId,
        title: assignment.module.title,
        description: assignment.module.description,
        durationMin: assignment.module.durationMin,
        dueAt: assignment.dueAt,
        required: assignment.required,
        note: assignment.note,
        targetType: assignment.targetType,
        assignedByName: assignment.assignedBy.name,
        brand: {
          name: assignment.module.category.brand.name,
          slug: assignment.module.category.brand.slug
        },
        category: {
          name: assignment.module.category.name,
          slug: assignment.module.category.slug
        },
        progress: {
          status,
          progressPct,
          completedAt
        },
        isCompleted,
        isOverdue,
        isDueSoon
      };
    })
    .sort((left, right) => {
      if (left.isOverdue !== right.isOverdue) {
        return left.isOverdue ? -1 : 1;
      }

      if (left.isDueSoon !== right.isDueSoon) {
        return left.isDueSoon ? -1 : 1;
      }

      const dueDiff = compareDatesAsc(left.dueAt, right.dueAt);
      if (dueDiff !== 0) {
        return dueDiff;
      }

      return right.id - left.id;
    });

  return {
    assignments: resolvedAssignments,
    summary: summarizeAssignments(resolvedAssignments)
  };
}

type AdminAssignmentsFilters = {
  query?: string;
  targetType?: AssignmentTargetType;
  department?: string;
};

export async function getAdminAssignmentsWorkspace(filters: AdminAssignmentsFilters = {}) {
  const where = {
    isActive: true,
    ...(filters.targetType ? { targetType: filters.targetType } : {}),
    ...(filters.department
      ? {
          OR: [
            { department: filters.department },
            {
              user: {
                department: filters.department
              }
            }
          ]
        }
      : {})
  };

  const [assignments, activeUsers] = await Promise.all([
    prisma.learningAssignment.findMany({
      where,
      orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      include: {
        assignedBy: {
          select: {
            id: true,
            name: true,
            role: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
            store: true,
            isActive: true
          }
        },
        module: {
          include: {
            category: {
              include: {
                brand: true
              }
            }
          }
        }
      }
    }),
    prisma.user.findMany({
      where: {
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        store: true
      }
    })
  ]);

  const normalizedQuery = filters.query?.trim().toLowerCase();
  const userIdsByDepartment = activeUsers.reduce((map, user) => {
    const key = user.department.trim() || "Без відділу";
    const bucket = map.get(key) ?? [];
    bucket.push(user);
    map.set(key, bucket);
    return map;
  }, new Map<string, typeof activeUsers>());

  const allTargetUsers = new Map<string, (typeof activeUsers)[number]>();

  for (const assignment of assignments) {
    if (assignment.targetType === AssignmentTargetType.USER && assignment.user) {
      allTargetUsers.set(assignment.user.id, {
        id: assignment.user.id,
        name: assignment.user.name,
        email: assignment.user.email,
        department: assignment.user.department,
        store: assignment.user.store
      });
      continue;
    }

    const departmentUsers = userIdsByDepartment.get(assignment.department?.trim() || "Без відділу") ?? [];
    for (const user of departmentUsers) {
      allTargetUsers.set(user.id, user);
    }
  }

  const targetUserIds = [...allTargetUsers.keys()];
  const targetModuleIds = [...new Set(assignments.map((assignment) => assignment.moduleId))];

  const [progresses, certificates] = await Promise.all([
    targetUserIds.length > 0 && targetModuleIds.length > 0
      ? prisma.userProgress.findMany({
          where: {
            userId: {
              in: targetUserIds
            },
            moduleId: {
              in: targetModuleIds
            }
          },
          select: {
            userId: true,
            moduleId: true,
            status: true,
            progressPct: true
          }
        })
      : Promise.resolve([]),
    targetUserIds.length > 0 && targetModuleIds.length > 0
      ? prisma.certificate.findMany({
          where: {
            userId: {
              in: targetUserIds
            },
            moduleId: {
              in: targetModuleIds
            }
          },
          select: {
            userId: true,
            moduleId: true
          }
        })
      : Promise.resolve([])
  ]);

  const progressMap = new Map(
    progresses.map((progress) => [`${progress.userId}:${progress.moduleId}`, readingStatus(progress)] as const)
  );
  const certificateSet = new Set(certificates.map((certificate) => `${certificate.userId}:${certificate.moduleId}`));
  const now = new Date();
  const dueSoonLimit = new Date(now.getTime() + ASSIGNMENT_DUE_SOON_DAYS * 24 * 60 * 60 * 1000);

  const rows = assignments
    .map((assignment) => {
      const targets =
        assignment.targetType === AssignmentTargetType.USER
          ? assignment.user
            ? [
                {
                  id: assignment.user.id,
                  name: assignment.user.name,
                  email: assignment.user.email,
                  department: assignment.user.department,
                  store: assignment.user.store
                }
              ]
            : []
          : userIdsByDepartment.get(assignment.department?.trim() || "Без відділу") ?? [];

      let completedUsers = 0;
      let inProgressUsers = 0;
      let notStartedUsers = 0;

      for (const target of targets) {
        const key = `${target.id}:${assignment.moduleId}` as const;
        const progress = progressMap.get(key);
        const isCompleted = progress?.status === ProgressStatus.COMPLETED || certificateSet.has(key);

        if (isCompleted) {
          completedUsers += 1;
          continue;
        }

        if (progress?.status === ProgressStatus.IN_PROGRESS) {
          inProgressUsers += 1;
        } else {
          notStartedUsers += 1;
        }
      }

      const affectedUsers = targets.length;
      const overdueUsers =
        assignment.dueAt && assignment.dueAt < now ? affectedUsers - completedUsers : 0;
      const dueSoonUsers =
        assignment.dueAt && assignment.dueAt >= now && assignment.dueAt <= dueSoonLimit
          ? affectedUsers - completedUsers
          : 0;
      const completionRate = affectedUsers > 0 ? Math.round((completedUsers / affectedUsers) * 100) : 0;

      return {
        id: assignment.id,
        moduleId: assignment.module.id,
        moduleTitle: assignment.module.title,
        moduleDescription: assignment.module.description,
        moduleDurationMin: assignment.module.durationMin,
        brandName: assignment.module.category.brand.name,
        categoryName: assignment.module.category.name,
        targetType: assignment.targetType,
        targetUserId: assignment.user?.id ?? null,
        targetLabel:
          assignment.targetType === AssignmentTargetType.USER
            ? assignment.user?.name ?? "Користувач недоступний"
            : assignment.department ?? "Без відділу",
        targetDepartment:
          assignment.targetType === AssignmentTargetType.USER
            ? assignment.user?.department ?? "—"
            : assignment.department ?? "Без відділу",
        targetEmail: assignment.user?.email ?? null,
        dueAt: assignment.dueAt,
        required: assignment.required,
        note: assignment.note,
        assignedByName: assignment.assignedBy.name,
        createdAt: assignment.createdAt,
        affectedUsers,
        completedUsers,
        inProgressUsers,
        notStartedUsers,
        overdueUsers: Math.max(overdueUsers, 0),
        dueSoonUsers: Math.max(dueSoonUsers, 0),
        completionRate
      };
    })
    .filter((row) => {
      if (!normalizedQuery) {
        return true;
      }

      return [
        row.moduleTitle,
        row.moduleDescription,
        row.brandName,
        row.categoryName,
        row.targetLabel,
        row.targetDepartment,
        row.targetEmail ?? "",
        row.assignedByName,
        row.note ?? ""
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });

  const summary = rows.reduce(
    (acc, row) => {
      acc.total += 1;
      if (row.required) acc.required += 1;
      if (row.targetType === AssignmentTargetType.USER) {
        acc.userAssignments += 1;
      } else {
        acc.departmentAssignments += 1;
      }
      acc.affectedUsers += row.affectedUsers;
      acc.completedUsers += row.completedUsers;
      acc.overdueUsers += row.overdueUsers;
      acc.dueSoonUsers += row.dueSoonUsers;
      return acc;
    },
    {
      total: 0,
      required: 0,
      userAssignments: 0,
      departmentAssignments: 0,
      affectedUsers: 0,
      completedUsers: 0,
      overdueUsers: 0,
      dueSoonUsers: 0
    }
  );

  const departments = [...new Set(activeUsers.map((user) => user.department.trim() || "Без відділу"))].sort((a, b) =>
    a.localeCompare(b, "uk")
  );

  return {
    rows,
    summary: {
      ...summary,
      completionRate: summary.affectedUsers > 0 ? Math.round((summary.completedUsers / summary.affectedUsers) * 100) : 0
    },
    departments
  };
}

export async function getAdminAuditTrail(filters: AdminAuditFilters = {}) {
  const normalizedQuery = filters.query?.trim();

  return prisma.adminAuditLog.findMany({
    where: {
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.targetType ? { targetType: filters.targetType } : {}),
      ...(normalizedQuery
        ? {
            OR: [
              { summary: { contains: normalizedQuery, mode: "insensitive" } },
              { targetLabel: { contains: normalizedQuery, mode: "insensitive" } },
              { targetId: { contains: normalizedQuery, mode: "insensitive" } },
              { actor: { name: { contains: normalizedQuery, mode: "insensitive" } } },
              { actor: { email: { contains: normalizedQuery, mode: "insensitive" } } }
            ]
          }
        : {})
    },
    orderBy: { createdAt: "desc" },
    take: filters.take ?? 60,
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true
        }
      }
    }
  });
}

export async function getAdminAuditSummary() {
  const dayAgo = new Date();
  dayAgo.setDate(dayAgo.getDate() - 1);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [total, last24h, last7d, userActions, contentActions, mediaActions] = await Promise.all([
    prisma.adminAuditLog.count(),
    prisma.adminAuditLog.count({
      where: {
        createdAt: {
          gte: dayAgo
        }
      }
    }),
    prisma.adminAuditLog.count({
      where: {
        createdAt: {
          gte: weekAgo
        }
      }
    }),
    prisma.adminAuditLog.count({
      where: {
        targetType: {
          in: ["user", "profile"]
        }
      }
    }),
    prisma.adminAuditLog.count({
      where: {
        targetType: {
          in: ["brand", "category", "module", "portal-page", "quiz", "assignment"]
        }
      }
    }),
    prisma.adminAuditLog.count({
      where: {
        targetType: "media"
      }
    })
  ]);

  return {
    total,
    last24h,
    last7d,
    userActions,
    contentActions,
    mediaActions
  };
}

export async function getDashboardData(userId: string, department?: string) {
  const now = new Date();
  const today = getActivityDay(now);
  const weekStart = shiftActivityDay(today, -6);
  const monthStart = shiftActivityDay(today, -29);

  const [
    storedProgress,
    quizAttemptsAggregate,
    certificatesCount,
    leaderboardRaw,
    leaderboardUsers,
    leaderboardAttempts,
    assignmentsData,
    activityDays,
    preferences,
    learningCatalog
  ] = await Promise.all([
    prisma.userProgress.findMany({
      where: { userId, module: { isPublished: true } },
      orderBy: [{ lastSeenAt: "desc" }, { progressPct: "desc" }, { moduleId: "asc" }],
      select: {
        moduleId: true,
        status: true,
        progressPct: true,
        completedAt: true,
        lastSeenAt: true
      }
    }),
    quizzesEnabled ? prisma.quizAttempt.findMany({
      where: { userId, module: { isPublished: true } },
      select: { moduleId: true, score: true, passed: true }
    }) : [],
    prisma.certificate.count({ where: { userId } }),
    prisma.userProgress.groupBy({
      by: ["userId"],
      where: { ...completedFilter, module: { isPublished: true } },
      _count: { _all: true }
    }),
    prisma.user.findMany({
      select: { id: true, name: true, department: true }
    }),
    quizzesEnabled ? prisma.quizAttempt.groupBy({
      by: ["userId", "moduleId"],
      where: { module: { isPublished: true } },
      _max: { score: true }
    }) : [],
    getResolvedAssignmentsForUser(userId, department),
    prisma.learningActivity.groupBy({
      by: ["day"],
      // Do not truncate a streak that started more than a month ago.
      where: { userId, day: { lte: today } },
      _count: { _all: true }
    }),
    prisma.appSetting.findMany({
      where: { OR: [{ key: showcaseKey }, { key: lastVisitKey(userId) },
        { key: { startsWith: readingPrefix(userId) } }, { key: { startsWith: personalPrefix(userId) } }] },
      select: { key: true, value: true, updatedAt: true }, orderBy: { updatedAt: "desc" }
    }),
    prisma.module.findMany({
      where: { isPublished: true },
      orderBy: [
        { category: { brand: { sortOrder: "asc" } } },
        { category: { sortOrder: "asc" } },
        { sortOrder: "asc" },
        { id: "asc" }
      ],
      select: {
        id: true,
        title: true,
        durationMin: true,
        isPublished: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { questions: true } },
        category: {
          select: {
            name: true,
            brand: { select: { id: true, name: true, slug: true } }
          }
        }
      }
    })
  ]);

  // Derive the summary, recent cards and resume target from the same lightweight
  // catalog. The dashboard never needs the full lesson bodies.
  const byId = new Map(learningCatalog.map(module => [module.id, module]));
  const totalModules = learningCatalog.length;
  const totalDurationMin = learningCatalog.reduce((sum, item) => sum + item.durationMin, 0);
  const newMaterials = [...learningCatalog]
    .sort((a, b) => (b.updatedAt ?? b.createdAt).getTime() - (a.updatedAt ?? a.createdAt).getTime() || b.id - a.id)
    .slice(0, 3);
  const progressList = storedProgress.map(readingStatus);
  const progress = progressList.flatMap(row => {
    const lesson = byId.get(row.moduleId);
    return lesson ? [{ ...row, module: lesson }] : [];
  });
  const completedModules = progress.filter(row => row.status === ProgressStatus.COMPLETED).length;
  const latest = progress.find(row => row.status === ProgressStatus.IN_PROGRESS);
  const visit = preferences.find(row => row.key === lastVisitKey(userId));
  const visited = typeof visit?.value === "number" ? byId.get(visit.value) : undefined;
  const previous = visited && progress.find(row => row.moduleId === visited.id);
  const resumeVisit = !!(visit && visited && previous?.status !== ProgressStatus.COMPLETED &&
    (!latest || visit.updatedAt >= latest.lastSeenAt));
  const currentProgress = resumeVisit && visited ? { module: visited, progressPct: previous?.progressPct ?? 0 } : latest;
  const states = new Map(preferences.map(row => [row.key, row.value]));
  function readingPlace(lesson: typeof learningCatalog[number], pct: number) {
    const state = readState(states.get(readingKey(userId, lesson.id)), lesson.updatedAt?.toISOString());
    return resumePlace(state, pct);
  }
  const readingQueue = progress.filter(row => row.status === ProgressStatus.IN_PROGRESS && row.progressPct < 100)
    .map(({ module, progressPct }) => ({
      id: module.id, title: module.title, brand: module.category.brand.name, category: module.category.name,
      progressPct, place: readingPlace(module, progressPct),
      remaining: Math.max(1, Math.round(module.durationMin * (100 - progressPct) / 100))
    })).sort((a, b) => Number(b.id === currentProgress?.module.id) - Number(a.id === currentProgress?.module.id));
  const completedByUser = new Map(leaderboardRaw.map((item) => [item.userId, item._count._all]));
  const bestScoresByUser = new Map<string, Map<number, number>>();
  for (const attempt of leaderboardAttempts) {
    if (attempt._max.score === null) continue;
    if (!bestScoresByUser.has(attempt.userId)) {
      bestScoresByUser.set(attempt.userId, new Map());
    }
    const moduleMap = bestScoresByUser.get(attempt.userId)!;
    moduleMap.set(attempt.moduleId, attempt._max.score);
  }

  const leaderboard = leaderboardUsers
    .map((learner) => {
      const moduleScores = bestScoresByUser.get(learner.id);
      const scores = moduleScores ? [...moduleScores.values()] : [];
      const avgScore = scores.length > 0
        ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
        : null;

      return {
        userId: learner.id,
        name: learner.name,
        department: learner.department,
        completed: completedByUser.get(learner.id) ?? 0,
        avgScore
      };
    })
    .sort((left, right) => right.completed - left.completed
      || left.name.localeCompare(right.name, "uk")
      || left.userId.localeCompare(right.userId, "en"));

  const progressPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
  const viewedPct = viewedPercentage(progress.reduce((sum, row) => sum + readingProgress(row), 0), totalModules);
  const inProgressModules = progress.filter((item) => item.status === ProgressStatus.IN_PROGRESS).length;
  const learnedMinutes = progress.reduce((sum, item) => {
    if (item.status === ProgressStatus.COMPLETED) {
      return sum + item.module.durationMin;
    }

    return sum + Math.round(item.module.durationMin * (item.progressPct / 100));
  }, 0);
  const remainingMinutes = Math.max(totalDurationMin - learnedMinutes, 0);
  const completed = progress.flatMap(row => row.status === ProgressStatus.COMPLETED && row.completedAt
    ? [{ day: getActivityDay(row.completedAt), duration: row.module.durationMin }] : []);
  const inMonth = completed.filter(row => row.day >= monthStart && row.day <= today);
  const inWeek = inMonth.filter(row => row.day >= weekStart);
  const completedLast7Days = inWeek.length;
  const completedLast30Days = inMonth.length;
  const completedMinutesLast30Days = inMonth.reduce((sum, item) => sum + item.duration, 0);
  const fortnight = shiftActivityDay(today, -13);
  const activeDaysLast14 = activityDays.filter(item => item.day >= fortnight).length;
  const activityByDay = new Map(activityDays.map(item => [item.day, item._count._all]));
  const monthlyActivity = Array.from({ length: 30 }, (_, index) => {
    const day = shiftActivityDay(today, index - 29);
    return { day, modulesCount: activityByDay.get(day) ?? 0, isToday: day === today };
  });
  const weeklyActivity = monthlyActivity.slice(-7);
  const streak = getActivityStreak(activityByDay.keys(), today);
  const revisit = progress.filter(row => row.status === ProgressStatus.COMPLETED && row.lastSeenAt &&
    (row.module.updatedAt > row.lastSeenAt || getActivityDay(row.lastSeenAt) < weekStart))
    .sort((a, b) => Number(b.module.updatedAt > b.lastSeenAt) - Number(a.module.updatedAt > a.lastSeenAt)
      || a.lastSeenAt.getTime() - b.lastSeenAt.getTime())[0];
  const continueModuleRemainingMin =
    currentProgress && currentProgress.progressPct < 100
      ? Math.max(Math.round(currentProgress.module.durationMin * ((100 - currentProgress.progressPct) / 100)), 1)
      : 0;
  // Best score per module — more accurate than raw attempt average
  const dashBestByModule = getBestModuleScores(quizAttemptsAggregate);
  const passedIds = new Set(quizAttemptsAggregate.filter(attempt => attempt.passed).map(attempt => attempt.moduleId));
  const dashBestScores = [...dashBestByModule.values()];
  const averageQuizScore = dashBestScores.length > 0
    ? Math.round(dashBestScores.reduce((s, v) => s + v, 0) / dashBestScores.length)
    : null;
  const quizAttemptsCount = quizAttemptsAggregate.length;
  const modulesLeft = Math.max(totalModules - completedModules, 0);
  const projectedCompletionDays =
    modulesLeft === 0
      ? 0
      : completedLast30Days > 0
        ? Math.ceil(modulesLeft / (completedLast30Days / 30))
        : null;

  return {
    totalModules,
    completedModules,
    inProgressModules,
    progressPct,
    viewedPct,
    readingQueue,
    continuePlace: currentProgress ? readingPlace(currentProgress.module, currentProgress.progressPct) : null,
    continueModule: currentProgress?.module ?? null,
    resumeVisit,
    reviewModuleIds: [...dashBestByModule.keys()].filter(id => !passedIds.has(id)),
    continueModuleProgress: currentProgress?.progressPct ?? 0,
    continueModuleRemainingMin,
    newMaterials,
    certificatesCount,
    leaderboard,
    assignments: assignmentsData.assignments.map(item => ({
      ...item,
      hasQuiz: quizzesEnabled && (byId.get(item.moduleId)?._count.questions ?? 0) > 0
    })),
    assignmentSummary: assignmentsData.summary,
    totalDurationMin,
    learnedMinutes,
    remainingMinutes,
    averageQuizScore,
    quizAttemptsCount,
    completedLast7Days,
    completedLast30Days,
    completedMinutesLast30Days,
    activeDaysLast14,
    weeklyActivity,
    monthlyActivity,
    streak,
    completedMinutesLast7Days: inWeek.reduce((sum, row) => sum + row.duration, 0),
    revisit: revisit ? { ...revisit.module, updated: revisit.module.updatedAt > revisit.lastSeenAt } : null,
    ...dashboardPreferences(preferences, byId, userId),
    projectedCompletionDays,
    learningOverview: buildLearningOverview({ modules: learningCatalog, progress: progressList, attempts: quizAttemptsAggregate })
  };
}

// Slug-і брендів що є внутрішніми (не показуємо у каталозі)
const INTERNAL_BRAND_SLUGS = ["pineapple-academy"];

export async function getBrandsCatalog() {
  return prisma.brand.findMany({
    where: { slug: { notIn: INTERNAL_BRAND_SLUGS } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      categories: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: { modules: true }
          }
        }
      }
    }
  });
}

export async function getBrandBySlug(brandSlug: string) {
  return prisma.brand.findUnique({
    where: { slug: brandSlug },
    include: {
      categories: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              modules: true
            }
          }
        }
      }
    }
  });
}

export async function getCategoryModules(brandSlug: string, categorySlug: string, userId: string) {
  const category = await prisma.category.findFirst({
    where: {
      slug: categorySlug,
      brand: {
        slug: brandSlug
      }
    },
    include: {
      brand: true,
      modules: {
        where: {
          isPublished: true
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          progresses: {
            where: { userId },
            take: 1
          }
        }
      }
    }
  });
  if (!category) return null;
  return { ...category, modules: category.modules.map(item => ({
    ...item, progresses: item.progresses.map(readingStatus)
  })) };
}

export async function getModuleDetails(moduleId: number, userId: string) {
  const lesson = await prisma.module.findFirst({
    where: { id: moduleId, isPublished: true },
    include: {
      category: {
        include: {
          brand: true
        }
      },
      questions: {
        ...(quizzesEnabled ? {} : { take: 0 }),
        orderBy: { sortOrder: "asc" }
      },
      progresses: {
        where: { userId },
        take: 1
      },
      attempts: {
        where: { userId },
        orderBy: { attemptedAt: "desc" },
        take: quizzesEnabled ? 5 : 0
      }
    }
  });
  return lesson && { ...lesson, progresses: lesson.progresses.map(readingStatus) };
}

export async function getNextReadingLesson(brandId: number, moduleId: number, userId: string) {
  const catalog = await prisma.module.findMany({
    where: {
      isPublished: true,
      category: { brandId },
      OR: [{ id: moduleId }, { progresses: { none: { userId, ...completedFilter } } }]
    },
    orderBy: [
      { category: { sortOrder: "asc" } }, { category: { name: "asc" } }, { categoryId: "asc" },
      { sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }
    ],
    select: {
      id: true, title: true, durationMin: true, categoryId: true,
      category: { select: { name: true } },
      progresses: { where: { userId }, select: { progressPct: true }, take: 1 }
    }
  });
  return nextReadingLesson(catalog, moduleId);
}

export async function getOtherPublishedLessons(categoryId: number, moduleId: number) {
  return prisma.module.findMany({
    where: { categoryId, isPublished: true, id: { not: moduleId } },
    select: { id: true, contentBlocks: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }]
  });
}

export async function getProfileData(userId: string) {
  const moduleSummary = {
    id: true, title: true, durationMin: true,
    category: { select: { name: true, brand: { select: { name: true, slug: true } } } }
  } as const;
  const [user, storedProgress, attempts, certificates, badges, assignmentsData, publishedModules, activityDays] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        middleName: true,
        email: true,
        phone: true,
        telegramUsername: true,
        birthday: true,
        avatarUrl: true,
        role: true,
        position: true,
        department: true,
        store: true,
        city: true,
        hireDate: true,
        notes: true,
        isActive: true,
        createdAt: true
      }
    }),
    prisma.userProgress.findMany({
      where: { userId },
      orderBy: [{ completedAt: "desc" }, { lastSeenAt: "desc" }],
      include: { module: { select: moduleSummary } }
    }),
    quizzesEnabled ? prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { attemptedAt: "desc" },
      include: { module: { select: moduleSummary } }
    }) : [],
    prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
      include: { module: { select: { title: true } } }
    }),
    prisma.userBadge.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
      include: { badge: true }
    }),
    getResolvedAssignmentsForUser(userId),
    prisma.module.findMany({
      where: { isPublished: true },
      orderBy: [{ category: { brand: { sortOrder: "asc" } } }, { category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { id: "asc" }],
      select: moduleSummary
    }),
    prisma.learningActivity.findMany({
      where: { userId, day: { lte: getActivityDay() } },
      select: { day: true, moduleId: true }, orderBy: [{ day: "asc" }, { viewedAt: "desc" }]
    })
  ]);

  const byDay = new Map<string, number[]>();
  for (const { day, moduleId } of activityDays) {
    const ids = byDay.get(day);
    if (ids) ids.push(moduleId);
    else byDay.set(day, [moduleId]);
  }
  const progressList = storedProgress.map(readingStatus);
  const completedModules = progressList.filter((item) => item.status === ProgressStatus.COMPLETED).length;

  // Best score per module (not simple average of all attempts)
  const { avgScore, passRate, testedModules } = getQuizStatistics(attempts);

  const totalMinutes = progressList.reduce((sum, item) => {
    if (item.status === ProgressStatus.COMPLETED) {
      return sum + item.module.durationMin;
    }

    return sum + Math.round(item.module.durationMin * (item.progressPct / 100));
  }, 0);

  return {
    user,
    progressList,
    attempts,
    certificates,
    badges,
    publishedModules,
    activityDays: Array.from(byDay, ([day, ids]) => ({ day, count: ids.length, ids })),
    assignments: assignmentsData.assignments,
    assignmentSummary: assignmentsData.summary,
    stats: {
      completedModules,
      avgScore,
      passRate,
      testedModules,
      totalMinutes
    }
  };
}

export async function getAdminOverview() {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    usersCount,
    activeUsersCount,
    adminsCount,
    managersCount,
    sellersCount,
    brandCount,
    categoryCount,
    modulesCount,
    certificatesCount,
    badgesCount,
    attemptsAggregate,
    completed,
    inProgress,
    notStarted,
    newUsersLast30Days,
    failedLoginAttemptsLast7Days,
    successfulLoginAttemptsLast7Days,
    recentUsers,
    recentActivity,
    recentModules,
    recentLoginAttempts,
    usersForDepartments,
    brandStructureRaw,
    unpublishedModulesCount,
    publishedModulesWithoutQuestionsCount,
    assignmentsWorkspace
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { role: "MANAGER" } }),
    prisma.user.count({ where: { role: "SELLER" } }),
    prisma.brand.count({ where: { slug: { notIn: INTERNAL_BRAND_SLUGS } } }),
    prisma.category.count(),
    prisma.module.count({ where: { isPublished: true } }),
    prisma.certificate.count(),
    prisma.badge.count(),
    quizzesEnabled ? prisma.quizAttempt.aggregate({
      _count: { _all: true },
      _avg: { score: true }
    }) : { _count: { _all: 0 }, _avg: { score: null } },
    prisma.userProgress.count({
      where: completedFilter
    }),
    prisma.userProgress.count({
      where: {
        status: ProgressStatus.IN_PROGRESS,
        ...(!quizzesEnabled && { progressPct: { lt: 100 } })
      }
    }),
    prisma.userProgress.count({
      where: {
        status: ProgressStatus.NOT_STARTED
      }
    }),
    prisma.user.count({
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    }),
    prisma.loginAttempt.count({
      where: {
        successful: false,
        attemptedAt: {
          gte: sevenDaysAgo
        }
      }
    }),
    prisma.loginAttempt.count({
      where: {
        successful: true,
        attemptedAt: {
          gte: sevenDaysAgo
        }
      }
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        name: true,
        role: true,
        department: true,
        store: true,
        isActive: true,
        createdAt: true
      }
    }),
    prisma.userProgress.findMany({
      orderBy: { lastSeenAt: "desc" },
      take: 7,
      select: {
        id: true,
        status: true,
        progressPct: true,
        lastSeenAt: true,
        completedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            department: true
          }
        },
        module: {
          select: {
            id: true,
            title: true,
            category: {
              select: {
                name: true,
                brand: {
                  select: {
                    name: true,
                    slug: true
                  }
                }
              }
            }
          }
        }
      }
    }),
    prisma.module.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        description: true,
        durationMin: true,
        isPublished: true,
        createdAt: true,
        category: {
          select: {
            name: true,
            slug: true,
            brand: {
              select: {
                name: true,
                slug: true
              }
            }
          }
        }
      }
    }),
    prisma.loginAttempt.findMany({
      orderBy: { attemptedAt: "desc" },
      take: 6,
      select: {
        id: true,
        email: true,
        ipAddress: true,
        successful: true,
        attemptedAt: true
      }
    }),
    prisma.user.findMany({
      select: {
        department: true
      }
    }),
    prisma.brand.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        description: true,
        sortOrder: true,
        categories: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            sortOrder: true,
            modules: {
              where: {
                isPublished: true
              },
              orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
              select: {
                id: true,
                title: true,
                description: true,
                durationMin: true,
                sortOrder: true,
                isPublished: true,
                createdAt: true
              }
            },
            _count: {
              select: {
                modules: true
              }
            }
          }
        }
      }
    }),
    prisma.module.count({
      where: {
        isPublished: false
      }
    }),
    quizzesEnabled ? prisma.module.count({
      where: {
        isPublished: true,
        questions: {
          none: {}
        }
      }
    }) : 0,
    getAdminAssignmentsWorkspace()
  ]);

  const departmentStats = [...usersForDepartments.reduce((acc, item) => {
    const key = item.department.trim() || "Без відділу";
    acc.set(key, (acc.get(key) ?? 0) + 1);
    return acc;
  }, new Map<string, number>()).entries()]
    .map(([department, usersCount]) => ({ department, usersCount }))
    .sort((a, b) => b.usersCount - a.usersCount)
    .slice(0, 6);

  const brandStructure = brandStructureRaw.map((brand) => {
    const categories = brand.categories.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: category.sortOrder,
      modulesCount: category._count.modules,
      modules: category.modules
    }));

    return {
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      logoUrl: brand.logoUrl,
      description: brand.description,
      sortOrder: brand.sortOrder,
      categoryCount: categories.length,
      moduleCount: categories.reduce((sum, category) => sum + category.modulesCount, 0),
      categories
    };
  });

  const overdueAssignmentsCount = assignmentsWorkspace.rows.filter((row) => row.overdueUsers > 0).length;
  const dueSoonAssignmentsCount = assignmentsWorkspace.rows.filter((row) => row.dueSoonUsers > 0).length;

  return {
    usersCount,
    activeUsersCount,
    inactiveUsersCount: Math.max(usersCount - activeUsersCount, 0),
    adminsCount,
    managersCount,
    sellersCount,
    brandCount,
    categoryCount,
    modulesCount,
    certificatesCount,
    badgesCount,
    attemptsCount: attemptsAggregate._count._all,
    averageScore: Math.round(attemptsAggregate._avg.score ?? 0),
    completed,
    inProgress,
    notStarted,
    totalProgressRecords: completed + inProgress + notStarted,
    newUsersLast30Days,
    failedLoginAttemptsLast7Days,
    successfulLoginAttemptsLast7Days,
    recentUsers,
    recentActivity: recentActivity.map(readingStatus),
    recentModules,
    recentLoginAttempts,
    departmentStats,
    brandStructure,
    actionCenter: {
      overdueAssignmentsCount,
      overdueLearnersCount: assignmentsWorkspace.summary.overdueUsers,
      dueSoonAssignmentsCount,
      dueSoonLearnersCount: assignmentsWorkspace.summary.dueSoonUsers,
      draftModulesCount: unpublishedModulesCount,
      modulesWithoutQuestionsCount: publishedModulesWithoutQuestionsCount,
      inactiveUsersCount: Math.max(usersCount - activeUsersCount, 0),
      failedLoginAttemptsLast7Days
    }
  };
}
