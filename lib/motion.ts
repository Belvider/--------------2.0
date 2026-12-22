"use client";

import { useSyncExternalStore } from "react";

const key = "pineapple-motion";
const change = "pineapple:motion";
const reduced = "(prefers-reduced-motion: reduce)";
let preference: boolean | undefined;

function read() {
  if (window.matchMedia(reduced).matches) return false;
  if (preference !== undefined) return preference;
  try { return window.localStorage.getItem(key) !== "off"; }
  catch { return true; }
}

function subscribe(update: () => void) {
  const query = window.matchMedia(reduced);
  function sync(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    preference = undefined;
    update();
  }
  query.addEventListener("change", update);
  window.addEventListener("storage", sync);
  window.addEventListener(change, update);
  return () => {
    query.removeEventListener("change", update);
    window.removeEventListener("storage", sync);
    window.removeEventListener(change, update);
  };
}

export function useMotionSetting() {
  return useSyncExternalStore(subscribe, read, () => true);
}

export function setMotionSetting(enabled: boolean) {
  preference = enabled;
  try { window.localStorage.setItem(key, enabled ? "on" : "off"); }
  catch { /* The current tab can still honor the switch. */ }
  window.dispatchEvent(new Event(change));
}
