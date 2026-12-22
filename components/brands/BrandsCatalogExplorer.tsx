"use client";

import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { getBrandVisual } from "@/lib/brand-visuals";
import { compareUkText } from "@/lib/ui";

type BrandCatalogExplorerProps = {
  brands: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logoUrl: string;
    categories: {
      id: number;
      name: string;
      slug: string;
      modulesCount: number;
    }[];
  }[];
};

type FilterKey = "all" | "new" | "largest" | "compact";

const FILTER_OPTIONS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Усі бренди" },
  { key: "new", label: "Нові напрями" },
  { key: "largest", label: "Найбільше модулів" },
  { key: "compact", label: "Швидкий старт" }
];

const NEW_BRAND_SLUGS = new Set(["harman", "whoop", "portable-power"]);

const BRAND_CONTEXT: Record<string, string> = {
  apple: "Екосистема та преміальна техніка",
  dyson: "Технології догляду та клімату",
  garmin: "Спорт, навігація та активний відпочинок",
  marshall: "Портативне та домашнє аудіо",
  jbl: "Бездротові колонки й навушники",
  playstation: "Консолі, ігри та периферія",
  cameras: "Фото, відео та креативні сценарії",
  smeg: "Дизайнерська кухонна техніка",
  harman: "Домашні та портативні аудіосистеми",
  whoop: "Фітнес, сон і відновлення",
  "portable-power": "Зарядні станції та резервне живлення"
};

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

export function BrandsCatalogExplorer({ brands }: BrandCatalogExplorerProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const preparedBrands = useMemo(
    () =>
      brands.map((brand) => {
        const modulesCount = brand.categories.reduce((sum, category) => sum + category.modulesCount, 0);
        const featuredCategories = [...brand.categories]
          .sort(
            (left, right) =>
              right.modulesCount - left.modulesCount || compareUkText(left.name, right.name) || left.id - right.id
          )
          .slice(0, 3);

        return {
          ...brand,
          modulesCount,
          categoryCount: brand.categories.length,
          featuredCategories,
          isNew: NEW_BRAND_SLUGS.has(brand.slug),
          contextLabel: BRAND_CONTEXT[brand.slug] ?? "Продуктові модулі та практичні сценарії"
        };
      }),
    [brands]
  );

  const filteredBrands = useMemo(() => {
    const normalizedQuery = normalizeQuery(query);

    return preparedBrands.filter((brand) => {
      const matchesFilter =
        filter === "all"
          ? true
          : filter === "new"
            ? brand.isNew
            : filter === "largest"
              ? brand.modulesCount >= 6
              : brand.categoryCount <= 2 || brand.modulesCount <= 4;

      if (!matchesFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        brand.name,
        brand.slug,
        brand.description ?? "",
        brand.contextLabel,
        ...brand.categories.map((category) => category.name)
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [preparedBrands, query, filter]);

  function visibleCategories(brand: (typeof preparedBrands)[number]) {
    const term = normalizeQuery(query);
    if (!term) return brand.featuredCategories;
    const matches = brand.categories.filter(category => normalizeQuery(category.name).includes(term));
    return matches.length ? matches : brand.featuredCategories;
  }

  const newestBrands = preparedBrands.filter(brand => brand.isNew);
  return (
    <section aria-label="Пошук у каталозі">
      <div className="collection-tools">
        <label className="collection-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" value={query} aria-label="Знайти бренд або категорію"
            onChange={event => setQuery(event.target.value)} placeholder="Знайти бренд або категорію" />
        </label>
        <div className="collection-filters" role="group" aria-label="Фільтр брендів">
          {FILTER_OPTIONS.map(option => (
            <button key={option.key} type="button" className="focus-ring" aria-pressed={option.key === filter}
              onClick={() => setFilter(option.key)}>{option.label}</button>
          ))}
        </div>
      </div>
      <div className="collection-results">
        <span role="status">Показано {filteredBrands.length} із {brands.length}</span>
        {!query && filter === "all" && newestBrands.length > 0 && (
          <div>Нові напрями
            {newestBrands.map(brand => <a key={brand.id} className="focus-ring" href={`#brand-${brand.slug}`}>{brand.name}</a>)}
          </div>
        )}
      </div>
      <div className="collection-grid">
        {filteredBrands.map((brand, i) => (
          <article key={brand.id} id={`brand-${brand.slug}`} className="card collection-tile" style={{ animationDelay: Math.min(i, 5) * 55 + "ms" }}>
            <header>
              <h2><Link href={`/brands/${brand.slug}`} className="focus-ring" aria-label={`Відкрити бренд ${brand.name}`}>{brand.name}</Link></h2>
              <ArrowUpRight size={20} aria-hidden="true" />
            </header>
            <p>{brand.contextLabel}</p>
            <ModuleArtwork brand={brand.name} category={brand.categories[0]?.name} title={brand.name} fallbackImage={getBrandVisual(brand.slug, brand.logoUrl).src} />
            <div className="collection-tags">
              {visibleCategories(brand).map(category => (
                <Link className="focus-ring" key={category.id} href={`/brands/${brand.slug}/${category.slug}`}>{category.name}</Link>
              ))}
            </div>
            <footer>
              <span>Категорій {brand.categoryCount} · Модулів {brand.modulesCount}</span>
              {brand.isNew && <strong>Новий</strong>}
            </footer>
          </article>
        ))}
      </div>
      {filteredBrands.length === 0 && (
        <div className="card collection-empty">
          <h2>Брендів не знайдено</h2>
          <p>Спробуйте іншу назву або змініть фільтр.</p>
          <button className="focus-ring portal-secondary" onClick={() => { setFilter("all"); setQuery(""); }}>Скинути пошук</button>
        </div>
      )}
    </section>
  );
}
