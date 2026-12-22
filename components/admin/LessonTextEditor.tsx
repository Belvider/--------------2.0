"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Bold, Code2, Heading3, Italic, List, ListOrdered, Pilcrow, Quote, Redo2, Undo2 } from "lucide-react";
import { draftHtml } from "@/lib/lesson-draft";
import { AdminImageField } from "@/components/admin/AdminImageField";

const tools = [
  [Pilcrow, "Абзац", "formatBlock", "p"], [Heading3, "Підзаголовок", "formatBlock", "h3"],
  [Bold, "Жирний", "bold"], [Italic, "Курсив", "italic"],
  [List, "Маркований список", "insertUnorderedList"], [ListOrdered, "Нумерований список", "insertOrderedList"],
  [Quote, "Цитата", "formatBlock", "blockquote"],
  [Undo2, "Скасувати дію", "undo"], [Redo2, "Повторити дію", "redo"]
] as const;

export function LessonTextEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [source, setSource] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const lastInput = useRef<string | null>(null);

  // React never replaces the selection or native undo history on a keystroke.
  useLayoutEffect(() => {
    if (field.current && value !== lastInput.current) {
      field.current.innerHTML = draftHtml(value, true);
      lastInput.current = value;
    }
  }, [value, source]);

  function commit() {
    if (!field.current) return;
    const html = draftHtml(field.current.innerHTML);
    lastInput.current = html;
    if (image && !field.current.contains(image)) setImage(null);
    onChange(html);
  }

  function format(command: string, argument?: string) {
    field.current?.focus();
    document.execCommand(command, false, argument);
  }

  return <div className="lesson-writing">
    <div className="writing-tools">
      {!source && tools.map(([Icon, label, command, argument]) => (
        <button type="button" key={label} aria-label={label} title={label}
          onMouseDown={event => event.preventDefault()} onClick={() => format(command, argument)}>
          <Icon size={17} aria-hidden="true" />
        </button>
      ))}
      <button type="button" aria-pressed={source} onClick={() => {
        lastInput.current = null;
        setImage(null);
        setSource(!source);
      }}><Code2 size={16} aria-hidden="true" />{source ? "До тексту" : "HTML"}</button>
    </div>
    {source ? (
      <textarea value={value} aria-label="HTML блоку" spellCheck={false} rows={14} onChange={event => onChange(event.target.value)} />
    ) : (
      <div className="writing-surface" ref={field} role="textbox" aria-multiline="true" aria-label="Текст блоку"
        contentEditable suppressContentEditableWarning onInput={commit}
        onPaste={event => { event.preventDefault(); format("insertText", event.clipboardData.getData("text/plain")); }}
        onDrop={event => event.preventDefault()}
        onClick={event => {
          if (event.target instanceof HTMLImageElement) setImage(event.target);
          if (event.target instanceof Element && event.target.closest("a")) event.preventDefault();
        }} />
    )}
    {image && <div className="writing-image">
      <AdminImageField folder="modules" label="Фото в тексті" value={image.getAttribute("src") ?? ""}
        onChange={url => { image.setAttribute("src", url); commit(); }} />
      <label>Опис фото<input value={image.alt} onChange={event => { image.alt = event.target.value; commit(); }} /></label>
      <button type="button" className="desk-button" onClick={() => setImage(null)}>Готово</button>
    </div>}
  </div>;
}
