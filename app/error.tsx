"use client";

import Link from "next/link";
import { RotateCw } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <main className="portal-message">
      <BrandMark size="sm" />
      <div className="card" role="alert">
        <h1 className="portal-page-title">Сторінку не вдалося завантажити</h1>
        <p className="portal-subtitle">Спробуйте ще раз або поверніться на головну сторінку.</p>
        <button className="portal-action focus-ring" onClick={reset}>
          <RotateCw size={16} aria-hidden="true" /> Спробувати ще раз
        </button>
        <Link className="portal-secondary focus-ring" href="/dashboard">На головну</Link>
      </div>
    </main>
  );
}
