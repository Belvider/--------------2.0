"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  FolderKanban,
  History,
  LayoutDashboard,
  Target,
  Users2
} from "lucide-react";

type NavLink = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const LINKS: NavLink[] = [
  { href: "/admin",             label: "Огляд",         icon: LayoutDashboard, exact: true },
  { href: "/admin/users",       label: "Команда",       icon: Users2 },
  { href: "/admin/reports",     label: "Звіти",         icon: BarChart3 },
  { href: "/admin/content",     label: "Матеріали",       icon: FolderKanban },
  { href: "/admin/assignments", label: "Призначення",    icon: Target },
  { href: "/admin/audit",       label: "Журнал",         icon: History }
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="Адмін-навігація">
      {LINKS.map((link) => {
        const Icon = link.icon;
        const active = link.exact
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(link.href + "/")
            || (link.href === "/admin/content" && /^\/admin\/(modules|portal-pages|media|showcase)(\/|$)/.test(pathname));

        return (
          <Link
            key={link.href}
            href={link.href as Route}
            aria-current={active ? "page" : undefined}
            className="focus-ring"
          >
            <Icon size={16} aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
