import { getActivityStreak, shiftActivityDay } from "@/lib/activity-days";
import { readingProgress, viewedPercentage } from "@/lib/learning-overview";

type ModuleInfo = {
  id: number;
  title: string;
  durationMin: number;
  category: { name: string; brand: { name: string; slug: string } };
};
type Progress = { moduleId: number; status: string; progressPct: number };
type Day = { day: string; count: number; ids?: number[] };

export function profileInsights(catalog: ModuleInfo[], progress: Progress[], days: Day[], today: string) {
  const records = new Map(progress.map(entry => [entry.moduleId, entry]));
  const lessons = catalog.map(item => {
    const record = records.get(item.id);
    const pct = readingProgress(record);
    return {
      id: item.id, title: item.title, category: item.category.name,
      brand: item.category.brand.name, slug: item.category.brand.slug, minutes: item.durationMin,
      pct, complete: record?.status === "COMPLETED",
      started: record?.status === "IN_PROGRESS" || pct > 0
    };
  });
  const groups = new Map<string, typeof lessons>();
  for (const item of lessons) {
    const group = groups.get(item.slug);
    if (group) group.push(item);
    else groups.set(item.slug, [item]);
  }
  const pct = (items: typeof lessons) => viewedPercentage(items.reduce((sum, item) => sum + item.pct, 0), items.length);
  const brands = Array.from(groups, ([slug, entries]) => ({
    slug, name: entries[0].brand, pct: pct(entries),
    ids: entries.map(item => item.id), completed: entries.filter(item => item.complete).length
  })).sort((a, b) => Number(b.pct > 0 && b.pct < 100) - Number(a.pct > 0 && a.pct < 100) || b.pct - a.pct);

  const active = new Map(days.filter(day => day.day <= today && day.count > 0).map(day => [day.day, day]));
  const published = new Set(lessons.map(item => item.id));
  const month = Array.from({ length: 30 }, (_, i) => {
    const day = shiftActivityDay(today, i - 29);
    const activity = active.get(day);
    return { day, count: activity?.count ?? 0, ids: (activity?.ids ?? []).filter(id => published.has(id)) };
  });
  let longest = 0;
  let run = 0;
  let previous = "";
  for (const day of [...active.keys()].sort()) {
    run = previous && shiftActivityDay(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const complete = lessons.filter(item => item.complete).length;
  const started = lessons.filter(item => item.started && !item.complete).length;
  return {
    lessons, brands, month, viewed: pct(lessons), complete, started,
    streak: getActivityStreak(active.keys(), today), longest,
    milestones: [
      { title: "Перший урок", note: "Завершено перший урок", condition: "Завершити перший урок", value: complete, goal: 1 },
      { title: "Три дні поспіль", note: "Навчання три дні поспіль", condition: "Навчатися три дні поспіль", value: longest, goal: 3 },
      { title: "П’ять уроків", note: "Завершено п’ять уроків", condition: "Завершити п’ять уроків", value: complete, goal: 5 },
      { title: "Повний напрям", note: "Пройдено всі уроки одного напряму", condition: "Завершити всі уроки одного напряму",
        value: Math.max(0, ...brands.map(b => b.pct)), goal: 100 }
    ]
  };
}
export type ProfileInsights = ReturnType<typeof profileInsights>;
