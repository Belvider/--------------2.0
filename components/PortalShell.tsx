import type { Role } from "@prisma/client";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { PortalBottomNav } from "@/components/PortalBottomNav";
import { PortalMobileHeader } from "@/components/PortalMobileHeader";
import { PortalNav } from "@/components/PortalNav";
import { SearchTrigger } from "@/components/SearchTrigger";
import { GlobalSearch } from "@/components/GlobalSearch";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { UserAvatar } from "@/components/UserAvatar";
import { MotionSwitch } from "@/components/SiteMotion";

type PortalShellProps = {
  user: {
    name: string;
    avatarUrl?: string | null;
    role: Role;
    department: string;
    store: string | null;
  };
  children: React.ReactNode;
  showScrollToTop?: boolean;
};

export function PortalShell({ user, children, showScrollToTop = true }: PortalShellProps) {
  return (
    <div className="portal-workspace">
      <div className="lg:hidden">
        <PortalMobileHeader user={{ name: user.name, avatarUrl: user.avatarUrl, role: user.role }} />
      </div>
      <header className="portal-topbar hidden lg:flex">
        <BrandMark size="sm" className="!p-0" imageClassName="!h-[2.65rem]" />
        <PortalNav role={user.role} />
        <SearchTrigger compact />
        <Link href="/profile" className="focus-ring portal-profile-dock" aria-label={`Профіль · ${user.name}`}>
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" className="portal-profile-avatar" />
          <span className="portal-profile-name">{user.name}</span>
        </Link>
        <form action="/api/auth/logout" method="post">
          <button type="submit" aria-label="Вийти" title="Вийти" className="focus-ring portal-logout">
            <LogOut size={16} aria-hidden="true" />
          </button>
        </form>
      </header>
      <main className="portal-main">{children}</main>
      <footer className="portal-end">
        <span>PineApple</span>
        <MotionSwitch />
      </footer>
      <PortalBottomNav role={user.role} />
      <GlobalSearch />
      {showScrollToTop && <ScrollToTopButton />}
    </div>
  );
}
