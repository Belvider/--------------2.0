// One build-time switch for lessons, admin tools and server routes. The
// question bank and historical attempts remain intact while quizzes are off.
export const quizzesEnabled = process.env.NEXT_PUBLIC_LESSON_QUIZZES === "true";

// Treat previously read lessons that were awaiting a quiz consistently across
// the portal, without issuing certificates or rewriting historical records.
export function readingStatus<T extends { status: string; progressPct: number; lastSeenAt?: Date; completedAt?: Date | null }>(row: T): T {
  if (quizzesEnabled || row.status !== "IN_PROGRESS" || row.progressPct < 100) return row;
  return {
    ...row,
    status: "COMPLETED",
    ...("completedAt" in row && !row.completedAt && row.lastSeenAt ? { completedAt: row.lastSeenAt } : {})
  };
}

export const completedFilter = quizzesEnabled
  ? { status: "COMPLETED" as const }
  : { OR: [{ status: "COMPLETED" as const }, { status: "IN_PROGRESS" as const, progressPct: { gte: 100 } }] };
