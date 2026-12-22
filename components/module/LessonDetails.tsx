"use client";

import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

type Props = Omit<ComponentPropsWithoutRef<"details">, "open"> & {
  label: ReactNode;
  summaryClassName?: string;
};

const transitions = new WeakMap<HTMLDetailsElement, Animation>();

function settle(details: HTMLDetailsElement, open: boolean) {
  const motion = transitions.get(details);
  transitions.delete(details);
  motion?.cancel();
  details.open = open;
  delete details.dataset.motion;
  details.querySelector<HTMLElement>(":scope > [data-details-body]")?.removeAttribute("inert");
}

// Search needs the final layout before measuring the target, even mid-collapse.
export function revealDetails(details: HTMLDetailsElement) {
  if (transitions.has(details)) settle(details, true);
  else details.open = true;
}

function toggle(event: MouseEvent<HTMLElement>) {
  const summary = event.currentTarget;
  const details = summary.parentElement as HTMLDetailsElement;
  const body = summary.nextElementSibling as HTMLElement;
  const opening = !details.open || details.dataset.motion === "closing";
  event.preventDefault();

  if (!body.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || (typeof document !== "undefined" && document.documentElement.dataset.siteMotion === "off")) {
    settle(details, opening);
    return;
  }

  // Keep the native disclosure open during the exit so the browser doesn't
  // hide its content until the last frame. Reverse in place on repeated taps.
  details.open = true;
  details.dataset.motion = opening ? "opening" : "closing";
  body.inert = !opening;
  const running = transitions.get(details);
  if (running) {
    if (running.currentTime === 0 && running.playbackRate > 0) settle(details, opening);
    else running.reverse();
    return;
  }

  // Fractional tracks follow the content as it wraps, including nested
  // disclosures and media that finish loading during the transition.
  const closed = { gridTemplateRows: "0fr", opacity: 0 };
  const expanded = { gridTemplateRows: "1fr", opacity: 1 };
  const motion = body.animate(opening ? [closed, expanded] : [expanded, closed], {
    duration: opening ? 390 : 300,
    easing: "cubic-bezier(.32, 0, .18, 1)",
    fill: "both"
  });
  transitions.set(details, motion);
  motion.onfinish = () => {
    if (transitions.get(details) === motion) settle(details, details.dataset.motion === "opening");
  };
}

export function LessonDetails({ label, summaryClassName = "", children, ...props }: Props) {
  return (
    <details {...props} data-lesson-details="">
      <summary className={`focus-ring ${summaryClassName}`} onClick={toggle}>
        <span>{label}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className="grid min-w-0" data-details-body="">
        <div className="flow-root min-h-0 min-w-0">{children}</div>
      </div>
    </details>
  );
}
