"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
const links = [
  { href: "/dashboard", label: "Головна" },
  { href: "/brands", label: "Бренди" },
  { href: "/services", label: "Сервіс" },
  { href: "/accessories", label: "Аксесуари" },
  { href: "/credits", label: "Кредити" },
  { href: "/profile", label: "Профіль" },
  { href: "/admin", label: "Адмін" }
] as const;

export function PortalNav({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <nav className="portal-nav" aria-label="Навігація порталу">
      {links.map(({ href, label }) => {
        if (href === "/admin" && role !== "ADMIN" && role !== "MANAGER") return null;
        const active = pathname === href || pathname.startsWith(href + "/")
          || (href === "/brands" && pathname.startsWith("/module/"));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className="focus-ring">
          {active && <span className="nav-glow" aria-hidden="true" />}
          {label}
        </Link>;
      })}
    </nav>
  );
}
