"use client";

import { useState } from "react";
import type { Role } from "@prisma/client";
import { Download, UserRoundPlus, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { AdminUsersTab } from "@/components/admin/tabs/AdminUsersTab";
import { AdminReportsTab } from "@/components/admin/tabs/AdminReportsTab";
import { AdminContentTab } from "@/components/admin/tabs/AdminContentTab";
import { AdminAssignmentsTab } from "@/components/admin/tabs/AdminAssignmentsTab";
import { AdminAuditTab } from "@/components/admin/tabs/AdminAuditTab";
import type { AdminContentBrandRow } from "@/components/admin/AdminContentTree";
import type { PortalPageContent, PortalPageSlug } from "@/lib/portal-pages";
import type { AdminUserRow } from "@/lib/admin-team";

type ConsoleTab = "users" | "reports" | "content" | "assignments" | "audit";

export type AdminConsoleProps = {
  currentUserId: string;
  role: Role;
  initialUsers: AdminUserRow[];
  brands: AdminContentBrandRow[];
  portalPages: Array<{
    slug: PortalPageSlug;
    path: string;
    adminLabel: string;
    description: string;
    content: PortalPageContent;
  }>;
  defaultTab?: ConsoleTab;
};

const titles: Record<ConsoleTab, string> = {
  users: "Команда", reports: "Звіти", content: "Навчальні матеріали",
  assignments: "Призначення", audit: "Журнал дій"
};

export function AdminConsole({
  currentUserId,
  role,
  initialUsers,
  brands,
  portalPages,
  defaultTab = "users"
}: AdminConsoleProps) {
  const activeTab = defaultTab;
  const params = useSearchParams();
  const [showCreate, setShowCreate] = useState(params.get("create") === "1");
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <section className="admin-console">
      <header className="admin-heading">
        <div>
          <p className="admin-caption">{role === "ADMIN" ? "Адміністратор" : "Менеджер"} · Керування порталом</p>
          <h1>{titles[activeTab]}</h1>
        </div>
        <div className="admin-buttons">
          {activeTab === "users" && role === "ADMIN" && (
            <button type="button" className="desk-button primary team-add" aria-controls="team-create"
              aria-expanded={showCreate} aria-label={showCreate ? "Згорнути форму" : "Додати працівника"}
              onClick={() => setShowCreate(value => !value)}>
              {showCreate ? <X size={17} aria-hidden="true" /> : <UserRoundPlus size={17} aria-hidden="true" />}
              <span>{showCreate ? "Згорнути форму" : "Додати працівника"}</span>
            </button>
          )}
          <a href="/api/admin/export" className="focus-ring desk-button" aria-label="Експорт прогресу в CSV" title="Експорт прогресу в CSV"><Download size={16} aria-hidden="true" /><span>Прогрес у CSV</span></a>
        </div>
      </header>
      {notice && (
        <div role="status" className="admin-notice">
          <span>{notice}</span>
          <button type="button" className="focus-ring" aria-label="Закрити повідомлення" onClick={() => setNotice(null)}><X size={18} /></button>
        </div>
      )}

      {/* Tab content — кожен таб в окремому компоненті */}
      {activeTab === "users" && (
        <AdminUsersTab
          key={params.toString()}
          showCreate={showCreate}
          initialInactive={params.get("status") === "inactive"}
          currentUserId={currentUserId}
          role={role}
          initialUsers={initialUsers}
          onNotice={setNotice}
        />
      )}

      {activeTab === "reports" && (
        <AdminReportsTab
          brands={brands}
          onNotice={setNotice}
        />
      )}

      {activeTab === "content" && (
        <AdminContentTab
          key={params.toString()}
          showCreate={params.get("create") === "module"}
          initialDrafts={params.get("status") === "draft"}
          role={role}
          initialBrands={brands}
          portalPages={portalPages}
          onNotice={setNotice}
        />
      )}

      {activeTab === "assignments" && (
        <AdminAssignmentsTab
          role={role}
          users={initialUsers}
          brands={brands}
        />
      )}

      {activeTab === "audit" && (
        <AdminAuditTab
          onNotice={setNotice}
        />
      )}
    </section>
  );
}
