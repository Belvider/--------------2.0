"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { setMotionSetting, useMotionSetting } from "@/lib/motion";

export function MotionSwitch({ className = "portal-motion" }: { className?: string }) {
  const enabled = useMotionSetting();
  return (
    <button role="switch" aria-checked={enabled} type="button" className={className + " focus-ring"}
      onClick={() => setMotionSetting(!enabled)}>
      Анімації <span aria-hidden="true" />
    </button>
  );
}

const arrivals = [
  ".collection-tile", ".directory-card", ".lesson-row", "[data-direction]",
  "[data-dashboard] > section:not(:first-of-type, [data-product-story])", "[data-dashboard] > details",
  "[data-profile] > section", "[data-lesson-topic] article[data-material-anchor]",
  "[data-lesson-topic] > :first-child > h2", "[data-lesson-topic] figure"
].join(",");
const scenes = "[data-hero-art], .login-stage, .account-art";
const interactive = ".collection-tile,.directory-card,.lesson-row,[data-direction],[data-feature],.collection-hero,.login-stage,.directory-hero,[data-recommendation]";

// Keep the first paint and deep links immediately readable. Only animate
// content first encountered below the fold, including newly filtered results.
function observePage() {
  if (!("IntersectionObserver" in window)) return;
  const active = new Set<HTMLElement>();
  const tracked = new WeakSet<Element>();
  const initial = new WeakSet<Element>();
  const animations = new Set<Animation>();
  let frame = 0;
  let pointed: HTMLElement | null = null;
  let pointerFrame = 0;

  function draw() {
    frame = 0;
    const positions = Array.from(active, el => {
      const rect = (el.parentElement ?? el).getBoundingClientRect();
      const distance = (innerHeight * .48 - rect.top - rect.height * .5) / innerHeight;
      return { el, distance: Math.max(-.65, Math.min(.75, distance)) };
    });
    for (const { el, distance } of positions) el.style.setProperty("--drift", distance.toFixed(4));
  }
  function schedule() {
    if (active.size && !frame) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      const alreadyVisible = initial.delete(node);
      if (node.matches(scenes)) {
        if (entry.isIntersecting) active.add(node);
        else active.delete(node);
      } else if (entry.isIntersecting) {
        observer.unobserve(node);
        if (alreadyVisible || !node.animate || node.matches(":focus-within, :target") ||
          entry.boundingClientRect.top < innerHeight * .5 || node.querySelector(":target")) continue;
        const animation = node.animate(
          [{ opacity: .24, translate: "0 26px" }, { opacity: 1, translate: "0 0" }],
          { duration: 670, delay: Math.min(3, order++) * 60, easing: "cubic-bezier(.18,.8,.23,1)", fill: "backwards" }
        );
        animations.add(animation);
        animation.onfinish = animation.oncancel = () => animations.delete(animation);
      }
    }
    schedule();
  }, { rootMargin: "0px 0px -2% 0px" });

  const selector = scenes + "," + arrivals;
  function register(root: Element, firstPaint = false) {
    function watch(node: Element) {
      if (tracked.has(node)) return;
      tracked.add(node);
      if (firstPaint) initial.add(node);
      observer.observe(node);
    }
    if (root.matches(selector)) watch(root);
    root.querySelectorAll(selector).forEach(watch);
  }
  register(document.body, true);
  const changes = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (!(node instanceof HTMLElement) || node.isConnected) continue;
        const unwatch = (el: Element) => {
          if (tracked.delete(el)) observer.unobserve(el);
        };
        unwatch(node);
        node.querySelectorAll(selector).forEach(unwatch);
      }
      for (const node of record.addedNodes) if (node instanceof HTMLElement) register(node);
    }
    for (const el of active) if (!el.isConnected) active.delete(el);
  });
  changes.observe(document.body, { childList: true, subtree: true });

  function resetSpot() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    pointed?.style.removeProperty("--spot-x");
    pointed?.style.removeProperty("--spot-y");
    pointed?.style.removeProperty("--spot-light");
    pointed?.removeAttribute("data-lit");
    pointed = null;
  }
  let x = 0, y = 0;
  function placeSpot() {
    pointerFrame = 0;
    if (!pointed) return;
    const art = pointed.querySelector<HTMLElement>("[data-hero-art],[data-thumbnail]");
    const tint = art?.style.getPropertyValue("--light");
    if (tint) pointed.style.setProperty("--spot-light", tint);
    const box = pointed.getBoundingClientRect();
    pointed.style.setProperty("--spot-x", ((x - box.left) / box.width * 100).toFixed(1) + "%");
    pointed.style.setProperty("--spot-y", ((y - box.top) / box.height * 100).toFixed(1) + "%");
    pointed.dataset.lit = "";
  }
  function pointer(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>(interactive);
    if (card !== pointed) resetSpot();
    if (!card) return;
    pointed = card;
    x = event.clientX;
    y = event.clientY;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(placeSpot);
  }
  document.addEventListener("pointermove", pointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetSpot);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    observer.disconnect();
    changes.disconnect();
    cancelAnimationFrame(frame);
    animations.forEach(animation => animation.cancel());
    resetSpot();
    document.querySelectorAll<HTMLElement>(scenes).forEach(el => el.style.removeProperty("--drift"));
    document.removeEventListener("pointermove", pointer);
    document.documentElement.removeEventListener("pointerleave", resetSpot);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

function activeCenter() {
  const desktop = document.querySelector(".portal-nav a[aria-current]");
  const mobile = document.querySelector(".portal-bottom-nav-indicator");
  const indicator = desktop?.getClientRects().length ? desktop : mobile;
  if (!indicator) return;
  const rect = indicator.getBoundingClientRect();
  return { x: rect.x + rect.width / 2, mobile: indicator === mobile };
}

export function SiteMotion() {
  const path = usePathname();
  const enabled = useMotionSetting();
  const last = useRef(path);
  const wash = useRef<HTMLDivElement>(null);
  const center = useRef<ReturnType<typeof activeCenter>>(undefined);

  // Animate after Next commits a route. Native clicks, history and fragment
  // scrolling keep their normal timing, even on a slow connection.
  useLayoutEffect(() => {
    const changed = last.current !== path;
    last.current = path;
    const previous = center.current;
    const next = center.current = activeCenter();
    const main = document.querySelector<HTMLElement>(".portal-main, .login-layout");
    if (!changed || !enabled || !main?.animate || !wash.current ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const travel = next && previous && previous.mobile === next.mobile ? previous.x - next.x : 0;
    const tint = main.querySelector<HTMLElement>("[data-hero-art]")?.style.getPropertyValue("--light");
    wash.current.style.setProperty("--route-light", tint || "121 213 233");
    const easing = "cubic-bezier(.2,.76,.2,1)";
    const animations = [
      main.animate([{ opacity: .48 }, { opacity: 1 }], { duration: 430, easing }),
      wash.current.animate([
        { opacity: 0, transform: "translateX(-28%)" },
        { opacity: 1, offset: .23 },
        { opacity: 0, transform: "translateX(39%)" }
      ], { duration: 720, direction: travel > 0 ? "reverse" : "normal" })
    ];
    if (travel) {
      const marker = document.querySelector(next?.mobile ? ".portal-bottom-nav-indicator" : ".portal-nav a[aria-current] .nav-glow");
      if (marker) animations.push(marker.animate(
        [{ translate: travel + "px 0" }, { translate: "0 0" }], { duration: 520, easing }
      ));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [path, enabled]);
  useEffect(() => {
    document.documentElement.dataset.siteMotion = enabled ? "on" : "off";
    if (!enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return observePage();
  }, [enabled, path]);
  return <div ref={wash} className="route-wash" aria-hidden="true" />;
}
