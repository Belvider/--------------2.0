import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { PortalShell } from "@/components/PortalShell";
import { requireAuthPageUser } from "@/lib/guards";
import { getProgressStatusLabel } from "@/lib/progress";
import { getCategoryModules } from "@/lib/queries";

type PageProps = {
  params: Promise<{ brand: string; category: string }>;
};

export default async function CategoryPage({ params }: PageProps) {
  const user = await requireAuthPageUser();
  const { brand, category } = await params;
  const categoryData = await getCategoryModules(brand, category, user.id);

  if (!categoryData) {
    notFound();
  }

  const completedModules = categoryData.modules.filter((m) => m.progresses[0]?.status === "COMPLETED").length;
  const inProgressModules = categoryData.modules.filter((m) => m.progresses[0]?.status === "IN_PROGRESS").length;
  const totalDuration = categoryData.modules.reduce((sum, m) => sum + m.durationMin, 0);
  const nextModule =
    categoryData.modules.find((m) => m.progresses[0]?.status === "IN_PROGRESS") ??
    categoryData.modules.find((m) => !m.progresses[0] || m.progresses[0]?.status === "NOT_STARTED") ??
    categoryData.modules[0] ??
    null;

  return (
    <PortalShell user={user}>

      <section className="card collection-hero">
        <div>
          <Link className="focus-ring portal-back" href={`/brands/${brand}`}><ArrowLeft size={15} aria-hidden="true" />{categoryData.brand.name}</Link>
          <h1 className="portal-page-title">{categoryData.name}</h1>
          <p className="portal-subtitle">{categoryData.description}</p>
          <div className="collection-facts">
            <span>Завершено <strong>{completedModules} із {categoryData.modules.length}</strong></span>
            <span>У процесі <strong>{inProgressModules}</strong></span>
            <span><Clock3 size={15} aria-hidden="true" /> {totalDuration} хв</span>
          </div>
          {nextModule && <Link href={`/module/${nextModule.id}`} className="focus-ring portal-action" title={nextModule.title}>
            {inProgressModules ? "Продовжити навчання" : completedModules === categoryData.modules.length ? "Повторити матеріал" : "Почати навчання"}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>}
        </div>
        <ModuleArtwork brand={categoryData.brand.name} category={categoryData.name} title={nextModule?.title ?? categoryData.name} featured />
      </section>
      <section aria-label="Модулі категорії" className="lesson-list">
        {categoryData.modules.map((module, i) => {
          const progress = module.progresses[0];
          const status = progress?.status ?? "NOT_STARTED";
          const pct = Math.min(100, Math.max(0, progress?.progressPct ?? 0));
          return (
            <Link className="card focus-ring lesson-row" key={module.id} href={`/module/${module.id}`}>
              <div className="lesson-photo">
                <ModuleArtwork brand={categoryData.brand.name} category={categoryData.name} title={module.title} number={i + 1} />
              </div>
              <div>
                <div className="lesson-meta">
                  <span>Модуль {i + 1}</span> ·
                  <span>{getProgressStatusLabel(status, pct)}</span> · {module.durationMin} хв
                  {nextModule?.id === module.id && status !== "COMPLETED" && <strong>Наступний крок</strong>}
                </div>
                <h2>{module.title}</h2>
                <p>{module.description}</p>
                {pct > 0 && <div className="lesson-progress">
                  <div className="progress-track"><div className="progress-fill" style={{ width: pct + "%" }} /></div>
                  {pct}%
                </div>}
              </div>
              <span className="portal-secondary">
                {status === "IN_PROGRESS" ? "Продовжити" : status === "COMPLETED" ? "Переглянути" : "Почати"}
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
        {!nextModule && <p className="card collection-empty">У цій категорії поки немає модулів.</p>}
      </section>
    </PortalShell>
  );
}
