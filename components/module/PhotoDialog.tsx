"use client";

import { useEffect, useRef, useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import styles from "./PhotoDialog.module.css";

export type Photo = { src: string; alt: string };

export function PhotoDialog({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [enlarged, setEnlarged] = useState(false);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const area = viewport.current!;
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2;
    area.scrollTop = (area.scrollHeight - area.clientHeight) / 2;
  }, [enlarged]);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={photo.alt}
      onClose={event => { if (!event.currentTarget.open) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.panel}>
        <header>
          <p>{photo.alt}</p>
          <button type="button" className="focus-ring" aria-label={enlarged ? "Вмістити фото" : "Збільшити вдвічі"}
            onClick={() => setEnlarged(value => !value)}>
            {enlarged ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
          </button>
          <button type="button" className="focus-ring" aria-label="Закрити фото" onClick={() => dialog.current?.close()}>
            <X size={21} />
          </button>
        </header>
        <div className={styles.viewport} ref={viewport} data-enlarged={enlarged}
          tabIndex={enlarged ? 0 : -1} role="region" aria-label="Перегляд фото">
          {/* Keep the source resolution for diagrams and small lettering. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt={photo.alt} draggable={false} />
        </div>
      </div>
    </dialog>
  );
}
