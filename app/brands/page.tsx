import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandsCatalogExplorer } from "@/components/brands/BrandsCatalogExplorer";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { PortalShell } from "@/components/PortalShell";
import { requireAuthPageUser } from "@/lib/guards";
import { getBrandsCatalog } from "@/lib/queries";
import { compareUkText } from "@/lib/ui";

export default async function BrandsPage() {
  const user = await requireAuthPageUser();
  const brands = await getBrandsCatalog();

  const categoriesCount = brands.reduce((sum, brand) => sum + brand.categories.length, 0);
  const modulesCount = brands.reduce(
    (sum, brand) => sum + brand.categories.reduce((categorySum, category) => categorySum + category._count.modules, 0),
    0
  );
  const spotlightBrand = [...brands]
    .sort(
      (left, right) =>
        right.categories.reduce((sum, category) => sum + category._count.modules, 0) -
          left.categories.reduce((sum, category) => sum + category._count.modules, 0) ||
        compareUkText(left.name, right.name) ||
        left.id - right.id
    )[0];

  const catalogBrands = brands.map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    description: brand.description,
    logoUrl: brand.logoUrl,
    categories: brand.categories.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      modulesCount: category._count.modules
    }))
  }));

  return (
    <PortalShell user={user}>
      <section className="card collection-hero">
        <div>
          <span className="portal-chip">Каталог навчання</span>
          <h1 className="portal-page-title">Бренди та напрямки</h1>
          <div className="collection-facts">
            <span>Брендів <strong>{brands.length}</strong></span>
            <span>Категорій <strong>{categoriesCount}</strong></span>
            <span>Модулів <strong>{modulesCount}</strong></span>
          </div>
          {spotlightBrand && (
            <Link href={`/brands/${spotlightBrand.slug}`} className="portal-action focus-ring">
              Почати з {spotlightBrand.name}<ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
        </div>
        {spotlightBrand && (
          <ModuleArtwork brand={spotlightBrand.name} category={spotlightBrand.categories.find(c => c.name === "AirPods")?.name ?? spotlightBrand.categories[0]?.name}
            fallbackImage={spotlightBrand.logoUrl} title={spotlightBrand.name} featured />
        )}
      </section>
      <BrandsCatalogExplorer brands={catalogBrands} />
    </PortalShell>
  );
}
