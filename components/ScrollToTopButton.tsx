"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const VISIBILITY_OFFSET = 320;

export function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const overlapping = new Set<Element>();
    function updateVisibility() {
      setIsVisible(window.scrollY > VISIBILITY_OFFSET && overlapping.size === 0);
    }

    // Leave the story arrows and the footer switch unobstructed on phones.
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) overlapping.add(entry.target);
        else overlapping.delete(entry.target);
      }
      updateVisibility();
    });
    document.querySelectorAll("[data-scene-controls], .portal-end").forEach(node => observer?.observe(node));
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", updateVisibility);
    };
  }, []);

  function handleClick() {
    window.scrollTo({ top: 0 });
  }

  if (!isVisible) return null;

  return (
    <button
      type="button"
      aria-label="Повернутися вгору"
      onClick={handleClick}
      className="focus-ring fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] right-4 z-[55] inline-flex items-center gap-2 rounded-full border border-white/10 bg-[rgba(20,21,23,0.88)] px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(0,0,0,0.4)] backdrop-blur-[20px] transition-all duration-200 hover:bg-[rgba(36,37,39,0.96)] lg:bottom-6 lg:right-6"
    >
      <ArrowUp className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">До початку</span>
    </button>
  );
}
