import { RegisterForm } from "@/components/auth/RegisterForm";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata = { title: "Реєстрація | PineApple" };

export default function RegisterPage() {
  return (
    <AuthShell mode="register" title="Створити акаунт" subtitle="Вкажіть свої дані та місце роботи.">
      <RegisterForm />
    </AuthShell>
  );
}
