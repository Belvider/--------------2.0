"use client";

import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { getRequestError, requestJson } from "@/lib/http-client";
import { PasswordField } from "./PasswordField";

export function RegisterForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const formData = new FormData(event.currentTarget);
    const field = (name: string) => String(formData.get(name) ?? "").trim();
    const payload = {
      name: field("name"),
      email: field("email"),
      password: formData.get("password"),
      position: field("position"),
      department: field("department"),
      store: field("store")
    };

    setError(null);
    setLoading(true);
    try {
      await requestJson("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (requestError) {
      setError(getRequestError(requestError));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form auth-register" aria-busy={loading}>
      <div className="auth-field">
        <label htmlFor="name">Ім’я та прізвище</label>
        <input id="name" name="name" autoComplete="name" minLength={3} required placeholder="Олена Коваль" />
      </div>
      <div className="auth-field">
        <label htmlFor="email">Електронна пошта</label>
        <div className="auth-control">
          <Mail size={18} aria-hidden="true" />
          <input id="email" name="email" type="email" autoComplete="username" required placeholder="name@company.ua" />
        </div>
      </div>
      <PasswordField />
      <div className="auth-form-grid">
        <div className="auth-field">
          <label htmlFor="position">Посада</label>
          <input id="position" name="position" autoComplete="organization-title" minLength={2} required placeholder="Консультант" />
        </div>
        <div className="auth-field">
          <label htmlFor="department">Відділ</label>
          <input id="department" name="department" minLength={2} required placeholder="Аудіотехніка" />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor="store">Магазин</label>
        <input id="store" name="store" minLength={2} required placeholder="Київ №1" />
      </div>
      {error && <p role="alert" className="auth-message auth-message--error">{error}</p>}
      <button type="submit" disabled={loading} className="auth-submit focus-ring">
        {loading ? "Створюємо акаунт…" : "Зареєструватися"} <ArrowRight size={19} aria-hidden="true" />
      </button>
      <p className="auth-alternative">
        Уже маєте акаунт? <Link href="/login" className="auth-link focus-ring">Увійти</Link>
      </p>
    </form>
  );
}
