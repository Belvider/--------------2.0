// An App Router back navigation can reuse the previous server component tree.
// Only invalidate it once a write has actually reached the learning database.
let changed = false;
const listeners = new Set<() => void>();

export function learningUpdated() {
  changed = true;
  for (const update of listeners) update();
}

export function watchLearningUpdates(refresh: () => void) {
  function consume() {
    if (!changed) return;
    changed = false;
    refresh();
  }
  listeners.add(consume);
  consume();
  return () => { listeners.delete(consume); };
}
