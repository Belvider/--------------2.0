"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import type { ModuleContentBlock } from "@/lib/module-content";

type Props = {
  blocks: ModuleContentBlock[];
  selected: number;
  labels: Map<string, string>;
  select: (index: number) => void;
  move: (from: number, to: number) => void;
};

export function LessonOutline({ blocks, selected, labels, select, move }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const pointer = useRef({ id: -1, y: 0 });
  const dragging = !!drag;

  useEffect(() => {
    if (!dragging) return;
    let frame: number;
    function track() {
      const container = list.current!;
      const bounds = container.getBoundingClientRect();
      const { y } = pointer.current;
      if (y < bounds.top + 26) container.scrollTop -= 6;
      if (y > bounds.bottom - 26) container.scrollTop += 6;
      const row = document.elementFromPoint(bounds.left + bounds.width / 2,
        Math.min(bounds.bottom - 8, Math.max(bounds.top + 8, y)))?.closest("[data-outline-index]");
      if (row && container.contains(row)) {
        const to = Number(row.getAttribute("data-outline-index"));
        setDrag(current => current && current.to !== to ? { ...current, to } : current);
      }
      frame = requestAnimationFrame(track);
    }
    function cancel(event: KeyboardEvent) { if (event.key === "Escape") setDrag(null); }
    frame = requestAnimationFrame(track);
    window.addEventListener("keydown", cancel);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", cancel); };
  }, [dragging]);

  useEffect(() => {
    const container = list.current;
    const row = container?.children[selected] as HTMLElement | undefined;
    if (!container || !row) return;
    const top = row.offsetTop - container.scrollTop;
    if (top < 0 || top + row.offsetHeight > container.clientHeight) container.scrollTop = row.offsetTop - container.clientHeight / 2;
  }, [selected]);

  return <ol className="lesson-outline" ref={list} aria-label="Порядок блоків">
    {blocks.map((block, index) => {
      const title = block.title.trim() || labels.get(block.type);
      return <li key={index} data-outline-index={index} data-active={index === selected}
        data-dragging={drag?.from === index} data-target={drag?.to === index && drag.from !== index
          ? (drag.from < index ? "after" : "before") : undefined}>
        <button type="button" className="outline-handle" disabled={blocks.length < 2}
          aria-label={`Перемістити блок ${index + 1}`} title="Перетягніть або натисніть Alt і стрілку вгору чи вниз"
          onKeyDown={event => {
            if (!event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const next = index + (event.key === "ArrowUp" ? -1 : 1);
            if (next < 0 || next >= blocks.length) return;
            move(index, next);
            (list.current?.children[next].querySelector("button") as HTMLButtonElement)?.focus();
          }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = { id: event.pointerId, y: event.clientY };
            setDrag({ from: index, to: index });
          }}
          onPointerMove={event => { if (event.pointerId === pointer.current.id) pointer.current.y = event.clientY; }}
          onPointerUp={event => {
            if (!drag || event.pointerId !== pointer.current.id) return;
            if (drag.from !== drag.to) move(drag.from, drag.to);
            setDrag(null);
          }}
          onLostPointerCapture={() => setDrag(null)}>
          <GripVertical size={17} />
        </button>
        <button type="button" className="outline-pick" aria-current={selected === index} title={title}
          onClick={() => select(index)}>
          <small>{String(index + 1).padStart(2, "0")} · {labels.get(block.type)}</small>
          <span>{title}</span>
        </button>
      </li>;
    })}
  </ol>;
}
