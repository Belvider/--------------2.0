import type { ComponentProps } from "react";
import { PortalShell } from "@/components/PortalShell";
import { AdminNav } from "@/components/admin/AdminNav";

export function AdminShell({ user, children }: ComponentProps<typeof PortalShell>) {
  return (
    <PortalShell user={user}>
      <AdminNav />
      <div className="admin-content">{children}</div>
    </PortalShell>
  );
}
