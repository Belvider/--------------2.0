import type { Role, UserProgress } from "@prisma/client";
import { getActivityDay, shiftActivityDay } from "@/lib/activity-days";
import { readingProgress, viewedPercentage } from "@/lib/learning-overview";
import { readingStatus } from "@/lib/lesson-mode";

export type TeamActivity = "recent" | "away" | "none";
export type TeamProgress = "new" | "learning" | "complete";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  position: string;
  store: string | null;
  isActive: boolean;
  createdAt: string | Date;
  _count: { progresses: number; attempts?: number };
  avatarUrl?: string | null;
  telegramUsername?: string | null;
  learning?: ReturnType<typeof summarizeTeamLearning>;
};

type ModuleProgress = Pick<UserProgress, "moduleId" | "status" | "progressPct" | "lastSeenAt">;

// The query returns one row per published module with saved progress.
// Unopened modules still count towards the same denominator as the dashboard.
export function summarizeTeamLearning(progress: ModuleProgress[], total: number, today: string) {
  let viewed = 0;
  let completed = 0;
  let lastSeen: Date | null = null;
  for (const row of progress) {
    const pct = readingProgress(row);
    if (row.status === "NOT_STARTED" && !pct) continue;
    viewed += pct;
    if (readingStatus(row).status === "COMPLETED") completed++;
    if (!lastSeen || row.lastSeenAt > lastSeen) lastSeen = row.lastSeenAt;
  }

  const day = lastSeen && getActivityDay(lastSeen);
  const activity: TeamActivity = !day ? "none" : day >= shiftActivityDay(today, -6) ? "recent" : "away";
  const stage: TeamProgress = !day ? "new" : total > 0 && completed === total ? "complete" : "learning";
  const lastViewed = !day ? null : day === today ? "сьогодні" : day === shiftActivityDay(today, -1)
    ? "вчора" : day.split("-").reverse().join(".");

  return { total, completed, viewedPct: viewedPercentage(viewed, total), lastViewed, activity, stage };
}
