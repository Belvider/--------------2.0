"use client";

import { ArrowRight, LoaderCircle, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { getRequestError, requestJson } from "@/lib/http-client";
import { PasswordField } from "./PasswordField";

export function LoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    setError(null);
    setLoading(true);

    try {
      await requestJson("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: String(fields.get("email") ?? "").trim(), password: fields.get("password") })
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (requestError) {
      setError(getRequestError(requestError));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form" aria-busy={loading}>
      <div className="auth-field">
        <label htmlFor="email">Електронна пошта</label>
        <div className="auth-control">
          <Mail size={18} aria-hidden="true" />
          <input id="email" name="email" type="email" autoComplete="username" placeholder="name@company.ua" required />
        </div>
      </div>
      <PasswordField current />
      {error && <p role="alert" className="auth-message auth-message--error">{error}</p>}
      <button type="submit" disabled={loading} className="auth-submit focus-ring">
        {loading ? (
          <>Входимо… <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /></>
        ) : (
          <>Увійти <ArrowRight size={19} aria-hidden="true" /></>
        )}
      </button>
      <p className="auth-alternative">
        Ще немає акаунта? <Link href="/register" className="auth-link focus-ring">Створити акаунт</Link>
      </p>
    </form>
  );
}
