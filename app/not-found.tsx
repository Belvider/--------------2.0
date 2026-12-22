import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <main className="portal-message">
      <BrandMark size="sm" />
      <div className="card">
        <span className="portal-chip">Помилка 404</span>
        <h1 className="portal-page-title">Сторінку не знайдено</h1>
        <p className="portal-subtitle">Перевірте посилання або знайдіть потрібний матеріал у каталозі.</p>
        <Link className="portal-action focus-ring" href="/brands">До каталогу<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </main>
  );
}
