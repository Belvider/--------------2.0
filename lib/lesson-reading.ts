type Section = { top: number; bottom: number };

// The catalog contains the current lesson plus the unread ones in display order.
// Finish its category first, including any earlier lessons the reader skipped.
export function nextReadingLesson<T extends { id: number; categoryId: number }>(catalog: T[], moduleId: number) {
  const index = catalog.findIndex(item => item.id === moduleId);
  if (index < 0) return null;
  const remaining = [...catalog.slice(index + 1), ...catalog.slice(0, index)];
  return remaining.find(item => item.categoryId === catalog[index].categoryId) ?? remaining[0] ?? null;
}

// Only credit endings actually on screen. Jumping to a fragment near the end
// should leave earlier, skipped topics available in the contents.
export function getReadingPosition(sections: Section[], height: number, footer = 0) {
  const bottom = height - footer;
  const readingLine = Math.max(72, bottom * 0.28);
  let active = 0;
  const finished: number[] = [];
  sections.forEach((section, index) => {
    if (section.top <= readingLine) active = index;
    if (section.bottom > 60 && section.bottom <= bottom) finished.push(index);
  });
  return { active, finished };
}

export function observeLesson(root: HTMLElement | null, update: (active: number, finished: number[]) => void) {
  if (!root) return;
  const topics = Array.from(root.querySelectorAll<HTMLElement>("[data-lesson-topic]"));
  let frame = 0;
  const measure = () => {
    frame = 0;
    const { active, finished } = getReadingPosition(
      topics.map(topic => topic.getBoundingClientRect()),
      window.innerHeight,
      window.innerWidth < 1024 ? 80 : 0
    );
    update(active, finished);
  };
  const schedule = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
  observer?.observe(root);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();
  return () => {
    window.cancelAnimationFrame(frame);
    observer?.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

// Legacy progress and offline sessions may only have a percentage and a local cache.
export function restoreTopics(count: number, pct: number, stored?: string | null) {
  const seen = Math.min(count, Math.round(count * pct / 100));
  if (stored) {
    try {
      const indexes: unknown = JSON.parse(stored);
      if (Array.isArray(indexes) && indexes.every(i => Number.isInteger(i) && i >= 0 && i < count)) {
        const result = new Set<number>(indexes);
        if (result.size === seen) return result;
      }
    } catch { /* Use the saved percentage when a cache entry is malformed. */ }
  }
  return new Set(Array.from({ length: seen }, (_, index) => index));
}
