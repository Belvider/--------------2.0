import { LoaderCircle } from "lucide-react";

export function AuthBootScreen() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-[#0c0e12]">
      <p role="status" className="flex items-center gap-3 text-sm text-slate-200">
        <LoaderCircle className="animate-spin text-[var(--brand-strong)]" size={20} aria-hidden="true" />
        Завантажуємо портал…
      </p>
    </main>
  );
}
