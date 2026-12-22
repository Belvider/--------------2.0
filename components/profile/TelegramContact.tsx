"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Send } from "lucide-react";
import { getRequestError, requestJson } from "@/lib/http-client";
import { normalizeTelegramUsername, telegramFormatError, telegramProfileUrl } from "@/lib/telegram";
import styles from "./TelegramContact.module.css";

type Contact = { username: string | null };

export function TelegramLink({ username }: Contact) {
  const url = telegramProfileUrl(username);
  if (!url) return null;

  return (
    <a
      className={`focus-ring ${styles.link}`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Send size={16} aria-hidden="true" />
      <span>Написати в Telegram <span className={styles.handle}>@{username}</span></span>
    </a>
  );
}

export function TelegramContact({ username, editable }: Contact & { editable: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(username);
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function edit(value: string | null) {
    setDraft(value);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editable || pending || draft === null) return;
    if (draft.trim() && !normalizeTelegramUsername(draft)) {
      setError(telegramFormatError);
      return;
    }

    setPending(true);
    setError("");
    try {
      const result = await requestJson<{ telegramUsername: string | null }>("/api/profile/telegram", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramUsername: draft })
      });
      setSaved(result.telegramUsername);
      setDraft(null);
      router.refresh();
    } catch (requestError) {
      setError(getRequestError(requestError));
    } finally {
      setPending(false);
    }
  }

  if (!editable && !saved) return null;

  return (
    <div className={styles.contact}>
      {editable && draft !== null ? (
        <form className={styles.form} onSubmit={submit} onKeyDown={(event) => {
          if (event.key === "Escape" && !pending) edit(null);
        }}>
          <label htmlFor="profile-telegram">Telegram</label>
          <input
            id="profile-telegram"
            className="focus-ring"
            placeholder="@username або t.me/username"
            autoFocus
            autoCapitalize="none"
            spellCheck={false}
            maxLength={100}
            disabled={pending}
            value={draft}
            onChange={(event) => edit(event.target.value)}
            aria-describedby="telegram-hint"
            aria-invalid={Boolean(error)}
          />
          <p id="telegram-hint">Контакт бачитимуть адміністратори та менеджери, які мають доступ до профілю.</p>
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <button className={`focus-ring ${styles.link}`} disabled={pending || (!saved && !draft.trim())} type="submit">
              {pending ? "Зберігаємо…" : saved && !draft.trim() ? "Видалити контакт" : "Зберегти"}
            </button>
            <button type="button" className={`focus-ring ${styles.secondary}`} disabled={pending} onClick={() => edit(null)}>Скасувати</button>
            {saved && draft && <button type="button" className={`focus-ring ${styles.secondary}`} disabled={pending} onClick={() => edit("")}>Очистити</button>}
          </div>
        </form>
      ) : (
        <>
          <TelegramLink username={saved} />
          {editable && (saved ? (
            <button type="button" className={`focus-ring ${styles.secondary}`} onClick={() => edit(saved)} aria-label="Змінити Telegram" title="Змінити Telegram">
              <Pencil size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className={`focus-ring ${styles.link}`} onClick={() => edit("")}>
              <Send size={16} aria-hidden="true" /> Додати Telegram
            </button>
          ))}
        </>
      )}
    </div>
  );
}
