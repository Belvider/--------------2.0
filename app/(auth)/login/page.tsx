import { AuthShell } from "@/components/auth/AuthShell";
import { LessonShowcase } from "@/components/auth/LoginExperience";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata = { title: "Вхід | PineApple" };

export default function LoginPage() {
  return (
    <AuthShell
      mode="login"
      title="Вітаємо знову"
      subtitle="Увійдіть, щоб продовжити навчання."
      showcase={<LessonShowcase />}
    >
      <LoginForm />
    </AuthShell>
  );
}
