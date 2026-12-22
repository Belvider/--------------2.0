"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { getRequestError, requestJson } from "@/lib/http-client";
import { PasswordField } from "./PasswordField";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token")?.trim() ?? "";
  return <ResetForm key={token} token={token} />;
}

function ResetForm({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const password = new FormData(event.currentTarget).get("password");
    setLoading(true);
    setError(null);
    try {
      const data = await requestJson<{ message?: string }>("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password })
      });
      setMessage(data.message || "Пароль змінено. Увійдіть із новим паролем.");
    } catch (requestError) {
      setError(getRequestError(requestError));
    } finally {
      setLoading(false);
    }
  }

  if (message) {
    return (
      <div className="auth-form">
        <p role="status" className="auth-message auth-message--success">{message}</p>
        <Link href="/login" className="auth-submit focus-ring">Увійти</Link>
      </div>
    );
  }

  if (token.length < 10) {
    return (
      <div className="auth-form">
        <p role="alert" className="auth-message auth-message--error">Посилання неповне. Попросіть адміністратора надати нове.</p>
        <Link href="/forgot-password" className="auth-submit focus-ring">Як відновити доступ</Link>
        <Link href="/login" className="auth-link focus-ring">Повернутися до входу</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form" aria-busy={loading}>
      <PasswordField label="Новий пароль" />
      {error && <p role="alert" className="auth-message auth-message--error">{error}</p>}
      <button type="submit" disabled={loading} className="auth-submit focus-ring">
        {loading ? "Оновлюємо…" : "Змінити пароль"}
      </button>
      <p className="auth-alternative">
        <Link href="/forgot-password" className="auth-link focus-ring">Потрібне нове посилання?</Link>
      </p>
    </form>
  );
}
