"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  ArrowRight,
  BadgePercent,
  Cable,
  Headphones,
  MessagesSquare,
  PackagePlus,
  Scale,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { MaterialPermalink } from "@/components/MaterialPermalink";
import type { PortalCardIconKey, PortalPageContent } from "@/lib/portal-pages";
import { getPortalCardAnchor, getPortalCardItemAnchor } from "@/lib/content-anchors";

const iconMap: Record<PortalCardIconKey, LucideIcon> = {
  "shield-check": ShieldCheck,
  wrench: Wrench,
  headphones: Headphones,
  "badge-percent": BadgePercent,
  "messages-square": MessagesSquare,
  scale: Scale,
  cable: Cable,
  sparkles: Sparkles,
  "package-plus": PackagePlus
};

type PortalContentPageProps = {
  user: ComponentProps<typeof PortalShell>["user"];
  content: PortalPageContent;
};

export function PortalContentPage({ user, content }: PortalContentPageProps) {
  const totalItems = content.cards.reduce((sum, card) => sum + card.items.length, 0);

  return (
    <PortalShell user={user}>

      <section className="card reader-intro directory-hero" data-section={content.slug}>
        <div>
          <span className="portal-chip">{content.label}</span>
          <h1 className="portal-page-title">{content.title}</h1>
          <p className="portal-subtitle">{content.subtitle}</p>
          <div className="collection-facts">
            <span>Розділів <strong>{content.cards.length}</strong></span>
            <span>Навчальних пунктів <strong>{totalItems}</strong></span>
          </div>
        </div>
        <ModuleArtwork cardId={content.slug} title={content.title} featured />
      </section>
      <div className="directory-note">
        <strong>{content.sideLabel}</strong>
        <p>{content.sideText}</p>
      </div>
      <section className="directory-grid">
        {content.cards.map((card, index) => {
          const Icon = iconMap[card.icon] ?? Sparkles;
          const anchor = getPortalCardAnchor(content.slug, index);

          return (
            <article key={card.id} id={anchor} tabIndex={-1}
              className="card directory-card scroll-mt-6 focus:outline-none">
              {/* Шапка карточки */}
              <div className="flex items-start justify-between gap-3">
                <div className="inline-flex size-10 flex-none items-center justify-center rounded-[10px] border border-[rgba(40,178,158,0.2)] bg-[rgba(40,178,158,0.1)]">
                  <Icon className="size-5 text-[color:var(--brand-strong)]" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-[var(--font-heading)] text-[1.5rem] font-semibold leading-none text-white/10">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <MaterialPermalink anchor={anchor} title={card.title} compact />
                </div>
              </div>

              {/* Назва */}
              <div className="directory-photo">
                {card.imageUrl && /^(\/[^/]|https?:\/\/)/i.test(card.imageUrl) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.imageUrl} alt={card.imageAlt || card.title} loading="lazy"
                    className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                ) : <ModuleArtwork cardId={card.id} title={card.title} />}
              </div>
              <h2 className="mt-4 font-[var(--font-heading)] text-xl font-bold tracking-[-0.035em] leading-tight text-white sm:text-2xl">
                {card.title}
              </h2>

              {/* Опис */}
              {card.text && (
                <p className="mt-3 text-sm leading-7 text-slate-600">{card.text}</p>
              )}

              {/* Пункти */}
              {card.items.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {card.items.map((item, i) => (
                    <li
                      key={i}
                      id={getPortalCardItemAnchor(anchor, i)}
                      tabIndex={-1}
                      className="flex scroll-mt-6 items-start gap-2.5 border-t border-white/[0.08] py-2.5 text-sm text-slate-600 focus:outline-none"
                    >
                      <span className="mt-0.5 flex size-4 flex-none items-center justify-center rounded-full bg-[rgba(40,178,158,0.14)] text-[9px] font-bold text-[color:var(--brand-strong)]">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 leading-5">{item}</span>
                      <MaterialPermalink anchor={getPortalCardItemAnchor(anchor, i)} title={item} compact />
                    </li>
                  ))}
                </ul>
              )}

              {/* CTA */}
              {card.href && (
                <div className="mt-auto pt-5">
                  <Link
                    href={card.href as Route}
                    className="focus-ring bg-ink inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold"
                  >
                    Відкрити матеріал
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </article>
          );
        })}
      </section>

    </PortalShell>
  );
}
