import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getBrandVisual } from "@/lib/brand-visuals";
import { requireAuthPageUser } from "@/lib/guards";
import { getBrandBySlug } from "@/lib/queries";

type PageProps = {
  params: Promise<{ brand: string }>;
};

export default async function BrandPage({ params }: PageProps) {
  const user = await requireAuthPageUser();
  const { brand: brandSlug } = await params;
  const brand = await getBrandBySlug(brandSlug);

  if (!brand) {
    notFound();
  }

  const brandVisual = getBrandVisual(brand.slug, brand.logoUrl);
  const modulesCount = brand.categories.reduce((sum, category) => sum + category._count.modules, 0);
  const featuredCategory = [...brand.categories].sort((left, right) => right._count.modules - left._count.modules)[0] ?? null;

  return (
    <PortalShell user={user}>
      <section className="card collection-hero">
        <div>
          <Link href="/brands" className="focus-ring portal-back"><ArrowLeft size={15} aria-hidden="true" /> Усі бренди</Link>
          <h1 className="portal-page-title">{brand.name}</h1>
          <p className="portal-subtitle">{brand.description}</p>
          <div className="collection-facts">
            <span>Категорій <strong>{brand.categories.length}</strong></span>
            <span>Модулів <strong>{modulesCount}</strong></span>
          </div>
          {featuredCategory && <Link className="focus-ring portal-action" href={`/brands/${brand.slug}/${featuredCategory.slug}`}>
            Відкрити «{featuredCategory.name}»<ArrowRight size={17} aria-hidden="true" />
          </Link>}
        </div>
        <ModuleArtwork brand={brand.name} category={featuredCategory?.name} title={brand.name} fallbackImage={brandVisual.src} featured />
      </section>
      <section aria-label="Категорії" className="collection-grid">
        {brand.categories.map((category, i) => (
          <article className="card collection-tile" key={category.id} style={{ animationDelay: Math.min(i, 5) * 55 + "ms" }}>
            <header>
              <h2><Link className="focus-ring" href={`/brands/${brand.slug}/${category.slug}`}>{category.name}</Link></h2>
              <ArrowUpRight size={20} aria-hidden="true" />
            </header>
            <ModuleArtwork brand={brand.name} category={category.name} title={category.name} />
            <p>{category.description}</p>
            <footer><span>Модулів {category._count.modules}</span><strong>Відкрити</strong></footer>
          </article>
        ))}
      </section>
      {!brand.categories.length && <p className="card collection-empty">Матеріали бренду незабаром з’являться.</p>}
    </PortalShell>
  );
}
