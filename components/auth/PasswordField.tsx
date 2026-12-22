"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";

type PasswordFieldProps = {
  label?: string;
  current?: boolean;
};

export function PasswordField({ label = "Пароль", current = false }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const VisibilityIcon = visible ? EyeOff : Eye;

  return (
    <div className="auth-field">
      <label htmlFor="password">{label}</label>
      <div className="auth-control">
        <LockKeyhole size={18} aria-hidden="true" />
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
          spellCheck={false}
          autoCapitalize="none"
          placeholder="Введіть пароль"
          minLength={current ? undefined : 8}
          aria-describedby={current ? undefined : "password-hint"}
          required
        />
        <button
          type="button"
          className="auth-reveal focus-ring"
          aria-label={visible ? "Приховати пароль" : "Показати пароль"}
          aria-controls="password"
          onClick={() => setVisible(!visible)}
        >
          <VisibilityIcon size={19} aria-hidden="true" />
        </button>
      </div>
      {current ? (
        <Link href="/forgot-password" className="auth-link auth-forgot focus-ring">Забули пароль?</Link>
      ) : (
        <p id="password-hint" className="auth-hint">Щонайменше 8 символів, велика латинська літера й цифра.</p>
      )}
    </div>
  );
}
