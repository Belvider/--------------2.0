import { z } from "zod";

export function readingPrefix(userId: string) {
  return "lesson_reading_v1:" + encodeURIComponent(userId) + ":";
}

export function readingKey(userId: string, moduleId: number) {
  return readingPrefix(userId) + moduleId;
}

const format = z.object({
  version: z.string().datetime(),
  count: z.number().int().min(1).max(1000)
});

export const topicSnapshot = format.extend({
  seen: z.array(z.number().int().nonnegative()).max(1000)
}).refine(({ count, seen }) => seen.every(index => index < count) && new Set(seen).size === seen.length);

export const placeSnapshot = format.extend({
  topic: z.number().int().min(1),
  product: z.number().int().min(1).max(10000).nullable()
}).refine(({ topic, count }) => topic <= count);

export type ReadingState = z.infer<typeof format> & {
  seen: number[] | null;
  place: { topic: number; product: number | null; productName?: string } | null;
};

const stateSchema = format.extend({
  seen: z.array(z.number().int().nonnegative()).max(1000).nullable(),
  place: z.object({
    topic: z.number().int().positive(),
    product: z.number().int().positive().nullable(),
    productName: z.string().max(240).optional()
  }).nullable()
});

export function readState(value: unknown, version: string, count?: number): ReadingState | null {
  const result = stateSchema.safeParse(value);
  if (!result.success) return null;
  const state = result.data;
  if (state.version !== version || (count !== undefined && count !== state.count) ||
    (state.place && state.place.topic > state.count) ||
    (state.seen && (state.seen.some(i => i >= state.count) || new Set(state.seen).size !== state.seen.length))) return null;
  return state;
}

export function seenAtProgress(state: ReadingState | null, pct: number) {
  return state?.seen && Math.round(state.seen.length * 100 / state.count) === pct ? state.seen : null;
}

// The caller holds the same per-learner lock as the progress write.
// Merge the sets rather than adding percentages when two tabs read different topics.
export function mergeTopics(state: ReadingState | null, update: z.infer<typeof topicSnapshot>, pct: number): ReadingState {
  const previous = seenAtProgress(state, pct) ?? [];
  return {
    version: update.version, count: update.count, place: state?.place ?? null,
    seen: [...new Set([...previous, ...update.seen])].sort((a, b) => a - b)
  };
}

export type ResumePlace = NonNullable<ReadingState["place"]> & { count: number };

export function resumePlace(state: ReadingState | null, pct: number): ResumePlace | null {
  if (!state || pct >= 100) return null;
  const exact = seenAtProgress(state, pct);
  const seen = exact ? new Set(exact) : null;
  const isRead = (i: number) => seen ? seen.has(i) : i < Math.round(state.count * pct / 100);
  if (state.place && !isRead(state.place.topic - 1)) return { ...state.place, count: state.count };
  for (let i = 0; i < state.count; i++) {
    if (!isRead(i)) return { topic: i + 1, product: null, count: state.count };
  }
  return null;
}
