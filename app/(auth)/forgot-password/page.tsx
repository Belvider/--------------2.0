import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata = { title: "Відновлення доступу | PineApple" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell mode="recovery" title="Забули пароль?" subtitle="Доступ допоможе відновити адміністратор порталу або керівник відділу.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
