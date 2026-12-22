import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata = { title: "Новий пароль | PineApple" };

export default function ResetPasswordPage() {
  return (
    <AuthShell mode="recovery" title="Новий пароль" subtitle="Посилання для зміни пароля працює лише один раз.">
      <Suspense fallback={<div className="skeleton h-28 rounded-xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
