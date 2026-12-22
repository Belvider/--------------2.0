import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function ForgotPasswordForm() {
  const contact = process.env.PASSWORD_RESET_SUPPORT_CONTACT?.trim();

  return (
    <div className="auth-form">
      <ol className="account-steps">
        <li>Повідомте електронну адресу, з якою ви зареєструвалися.</li>
        <li>Отримайте новий пароль або одноразове посилання для його зміни.</li>
      </ol>
      {contact && <p className="auth-contact">{contact}</p>}
      <p className="auth-hint">Автоматичне надсилання листів зараз не використовується.</p>
      <Link href="/login" className="auth-submit focus-ring">
        <ArrowLeft size={18} aria-hidden="true" /> Повернутися до входу
      </Link>
    </div>
  );
}
