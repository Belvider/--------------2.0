"use client";

import { useEffect, useRef, useState } from "react";
import { Monitor, Smartphone, X } from "lucide-react";
import { lessonModels } from "@/lib/lesson-comparison";
import type { LessonDraft } from "@/lib/lesson-draft";

export function LessonPreviewDialog({ draft, onClose }: { draft: LessonDraft; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mobile, setMobile] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const timer = setTimeout(() => setFailed(true), 20000);
    function message(event: MessageEvent) {
      const child = frame.current?.contentWindow;
      if (!child || event.origin !== location.origin || event.source !== child) return;
      if (event.data === "preview:close") onClose();
      if (event.data === "preview:ready") {
        clearTimeout(timer);
        setReady(true);
        child.postMessage({ type: "preview:draft", draft }, location.origin);
      }
    }
    window.addEventListener("message", message);
    return () => {
      window.removeEventListener("message", message);
      clearTimeout(timer);
      node.close();
    };
  }, [draft, onClose]);

  const related = draft.blocks.length > 0 && lessonModels(draft.moduleId, draft.blocks).length < 2;
  const source = related ? `/lesson-preview?category=${draft.categoryId}&module=${draft.moduleId}` : "/lesson-preview";
  return <dialog ref={dialog} className="lesson-preview" aria-label="Попередній перегляд уроку"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header>
      <div><strong>Перегляд уроку</strong><small>Без збереження змін і прогресу</small></div>
      <button type="button" aria-label="Комп’ютер" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={18} /></button>
      <button type="button" aria-label="Телефон" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={18} /></button>
      <button type="button" aria-label="Закрити перегляд" onClick={onClose}><X size={20} /></button>
    </header>
    {!ready && <p role="status">{failed ? "Не вдалося відкрити урок. Закрийте перегляд і спробуйте ще раз." : "Готуємо урок…"}</p>}
    <iframe ref={frame} title="Чернетка уроку" data-mobile={mobile} src={source} />
  </dialog>;
}
