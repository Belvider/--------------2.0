"use client";

import { quizzesEnabled } from "@/lib/lesson-mode";
import { getRequestError } from "@/lib/http-client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import { Activity, ArrowUpRight, ChevronDown, Clock3, GraduationCap, Search, Send, ShieldCheck, SlidersHorizontal, Users, UserRound } from "lucide-react";
import { AdminCreateUserForm } from "@/components/admin/AdminCreateUserForm";
import { UserAvatar } from "@/components/UserAvatar";
import type { AdminUserRow as UserRow, TeamActivity, TeamProgress } from "@/lib/admin-team";
import { telegramProfileUrl } from "@/lib/telegram";
import { formatDate } from "@/lib/ui";

type AdminUsersTabProps = {
  currentUserId: string;
  role: Role;
  initialUsers: UserRow[];
  showCreate?: boolean;
  initialInactive?: boolean;
  onNotice: (msg: string) => void;
};

const USERS_PER_PAGE = 20;
const roles = { ADMIN: "Адміністратор", MANAGER: "Менеджер", SELLER: "Продавець" };

export function AdminUsersTab({ currentUserId, role, initialUsers, onNotice, initialInactive, showCreate }: AdminUsersTabProps) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [userQuery, setUserQuery] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [bulkUserAction, setBulkUserAction] = useState<"activate" | "deactivate" | "set-role" | "delete">("activate");
  const [bulkUserRole, setBulkUserRole] = useState<Role>("SELLER");
  const [isApplyingBulk, setIsApplyingBulk] = useState(false);
  const [usersPage, setUsersPage] = useState(1);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [status, setStatus] = useState(initialInactive ? "inactive" : "");
  const [roleFilter, setRoleFilter] = useState("");
  const [activity, setActivity] = useState<TeamActivity | "">("");
  const [stage, setStage] = useState<TeamProgress | "">("");
  const [showFilters, setShowFilters] = useState(Boolean(initialInactive));
  const [editor, setEditor] = useState<Pick<UserRow, "id" | "role" | "isActive"> | null>(null);
  const admin = role === "ADMIN";
  const busy = Boolean(pendingUserId) || isApplyingBulk;
  const filterCount = [roleFilter, status, stage].filter(Boolean).length;
  const hasFilters = Boolean(userQuery || activity || filterCount);

  function clearFilters() {
    setShowFilters(false);
    setActivity("");
    setStage("");
    setRoleFilter("");
    setStatus("");
    setUserQuery("");
    resetSelection();
  }

  function resetSelection() {
    setUsersPage(1);
    setSelectedUserIds([]);
  }
  useEffect(() => {
    setUsers(initialUsers);
    setSelectedUserIds((previous) => previous.filter((id) => initialUsers.some((user) => user.id === id)));
  }, [initialUsers]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter(u => {
      const handle = u.telegramUsername ? `@${u.telegramUsername} https://t.me/${u.telegramUsername}` : "";
      return (!roleFilter || roleFilter === u.role)
        && (!status || u.isActive === (status === "active"))
        && (!activity || (u.learning?.activity ?? "none") === activity)
        && (!stage || (u.learning?.stage ?? "new") === stage)
        && [u.name, u.email, u.department, u.store, u.position, u.role, roles[u.role], handle].join(" ").toLowerCase().includes(q);
    });
  }, [userQuery, users, status, roleFilter, activity, stage]);
  useEffect(() => {
    setUsersPage((page) => Math.min(page, Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE))));
  }, [filteredUsers.length]);

  const filteredSelectableIds = useMemo(
    () => filteredUsers.filter((u) => u.id !== currentUserId).map((u) => u.id),
    [currentUserId, filteredUsers]
  );
  const selected = useMemo(() => {
    const matching = new Set(filteredSelectableIds);
    return new Set(selectedUserIds.filter(id => matching.has(id)));
  }, [selectedUserIds, filteredSelectableIds]);
  const allFilteredSelected = selected.size > 0 && selected.size === filteredSelectableIds.length;
  const activeCount = users.filter(u => u.isActive).length;
  const recent = users.filter(u => u.learning?.activity === "recent").length;
  const away = users.filter(u => u.learning?.activity === "away").length;
  const activityFilters = [
    { id: "", label: "Уся команда", count: users.length, Icon: Users },
    { id: "recent", label: "Навчалися за 7 днів", count: recent, Icon: Activity },
    { id: "away", label: "Перерва від 7 днів", count: away, Icon: Clock3 },
    { id: "none", label: "Ще не почали", count: users.length - recent - away, Icon: GraduationCap }
  ] as const;

  function toggle(id: string, checked: boolean) {
    setSelectedUserIds((prev) => checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id));
  }

  function toggleAll(checked: boolean) {
    setSelectedUserIds((prev) => {
      const ids = new Set(filteredSelectableIds);
      return checked ? [...new Set([...prev, ...filteredSelectableIds])] : prev.filter((id) => !ids.has(id));
    });
  }

  async function saveUser(user: UserRow) {
    if (pendingUserId || isApplyingBulk) return;
    setPendingUserId(user.id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: user.id, role: user.role, isActive: user.isActive })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) { onNotice(data.error ?? "Помилка збереження"); return; }
      setUsers(previous => previous.map(item => item.id === user.id ? user : item));
      setSelectedUserIds(previous => previous.filter(id => id !== user.id));
      setEditor(null);
      onNotice(`«${user.name}» оновлено`);
      router.refresh();
    } catch (requestError) {
      onNotice(getRequestError(requestError));
    } finally {
      setPendingUserId(null);
    }
  }

  async function deleteUser(id: string, name: string) {
    if (pendingUserId || isApplyingBulk) return;
    try {
      if (!window.confirm(`Видалити «${name}»? Цю дію не можна скасувати.`)) return;
      setPendingUserId(id);
      const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) { onNotice(data.error ?? "Помилка видалення"); return; }
      onNotice(`«${name}» видалено`);
      setUsers((previous) => previous.filter((user) => user.id !== id));
      setSelectedUserIds(previous => previous.filter(item => item !== id));
      setEditor(null);
      router.refresh();
    } catch (requestError) {
      onNotice(getRequestError(requestError));
    } finally {
      setPendingUserId(null);
    }
  }

  async function applyBulk() {
    if (isApplyingBulk || pendingUserId) return;
    try {
      const ids = [...selected];
      if (!ids.length) { onNotice("Оберіть хоча б одного"); return; }
      if (bulkUserAction === "delete" && !window.confirm(`Видалити ${ids.length} користувачів?`)) return;
      setIsApplyingBulk(true);
      const res = await fetch("/api/admin/users/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userIds: ids, action: bulkUserAction, role: bulkUserAction === "set-role" ? bulkUserRole : undefined })
      });
      const data = (await res.json()) as { affectedCount?: number; error?: string };
      if (!res.ok) { onNotice(data.error ?? "Помилка"); return; }
      setUsers(previous => bulkUserAction === "delete"
        ? previous.filter(user => !selected.has(user.id))
        : previous.map(user => {
          if (!selected.has(user.id)) return user;
          return bulkUserAction === "set-role" ? { ...user, role: bulkUserRole }
            : { ...user, isActive: bulkUserAction === "activate" };
        }));
      setEditor(null);
      setSelectedUserIds([]);
      onNotice(`Застосовано до ${data.affectedCount ?? 0} користувачів`);
      router.refresh();
    } catch (requestError) {
      onNotice(getRequestError(requestError));
    } finally {
      setIsApplyingBulk(false);
    }
  }

  return (
    <div className="team-directory mt-6 space-y-5">
      {admin && <div id="team-create" hidden={!showCreate}><AdminCreateUserForm /></div>}

      <div className="team-activity" role="group" aria-label="Активність у навчанні">
        {activityFilters.map(({ id, label, count, Icon }) => (
          <button type="button" key={id} aria-pressed={activity === id} data-activity={id}
            onClick={() => { setActivity(activity === id ? "" : id); resetSelection(); }}>
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
            <strong>{count}</strong>
          </button>
        ))}
      </div>

      <div className="admin-filters team-filters">
        <label>
          <Search size={17} aria-hidden="true" />
          <input type="search" value={userQuery}
            onChange={event => { setUserQuery(event.target.value); resetSelection(); }}
            aria-label="Пошук за іменем, поштою, Telegram, роллю, відділом або магазином" placeholder="Ім’я, пошта, Telegram" />
        </label>
        <button type="button" className="team-filter-toggle" aria-controls="team-filters" aria-expanded={showFilters}
          aria-label="Фільтри команди" onClick={() => setShowFilters(open => !open)}>
          <SlidersHorizontal size={18} aria-hidden="true" />{filterCount > 0 && <span>{filterCount}</span>}
        </button>
        <div className="team-selects" id="team-filters" data-open={showFilters}>
          <select aria-label="Фільтр за роллю" value={roleFilter} onChange={event => { setRoleFilter(event.target.value); resetSelection(); }}>
            <option value="">Усі ролі</option>
            {Object.entries(roles).map(([id, name]) => <option key={id} value={id}>{name} · {users.filter(u => u.role === id).length}</option>)}
          </select>
          <select aria-label="Статус акаунта" value={status} onChange={event => { setStatus(event.target.value); resetSelection(); }}>
            <option value="">Усі акаунти</option>
            <option value="active">Активні · {activeCount}</option>
            <option value="inactive">Неактивні · {users.length - activeCount}</option>
          </select>
          <select aria-label="Прогрес навчання" value={stage} onChange={event => { setStage(event.target.value as TeamProgress | ""); resetSelection(); }}>
            <option value="">Увесь прогрес</option>
            <option value="new">Не почали</option>
            <option value="learning">У процесі</option>
            <option value="complete">Завершили все</option>
          </select>
        </div>
      </div>
      <div className="admin-list-count team-count">
        {admin && filteredSelectableIds.length > 0 && (
          <label>
            <input type="checkbox" aria-label="Вибрати всіх знайдених працівників" checked={allFilteredSelected}
              onChange={e => toggleAll(e.target.checked)} disabled={busy} />
            Обрати знайдених
          </label>
        )}
        <span role="status">Знайдено {filteredUsers.length} із {users.length}</span>
        {hasFilters && <button type="button" onClick={clearFilters}>Скинути фільтри</button>}
      </div>

      {/* Масові дії */}
      {admin && selected.size > 0 && (
        <div className="rounded-[14px] border border-white/10 bg-white/[0.025] p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <p className="text-sm text-slate-500">
              <span className="font-semibold text-white">{selected.size}</span> обрано
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => toggleAll(true)} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-ink">Обрати всіх знайдених</button>
              <button type="button" onClick={() => setSelectedUserIds([])} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-ink">Очистити</button>
              <select aria-label="Дія для вибраних працівників" value={bulkUserAction} onChange={(e) => setBulkUserAction(e.target.value as typeof bulkUserAction)} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white">
                <option value="activate">Активувати</option>
                <option value="deactivate">Деактивувати</option>
                <option value="set-role">Змінити роль</option>
                <option value="delete">Видалити</option>
              </select>
              {bulkUserAction === "set-role" && (
                <select aria-label="Нова роль для вибраних працівників" value={bulkUserRole} onChange={(e) => setBulkUserRole(e.target.value as Role)} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white">
                  {Object.entries(roles).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              )}
              <button type="button" onClick={applyBulk} disabled={!selected.size || isApplyingBulk || Boolean(pendingUserId)} className="focus-ring rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">
                {isApplyingBulk ? "Застосовую..." : "Застосувати"}
              </button>
            </div>
          </div>
        </div>
      )}

      <table className="team-list" aria-label="Працівники">
        <thead className="sr-only">
          <tr><th>Працівник</th><th>Робота й доступ</th><th>Навчання</th><th>Дії</th><th>Керування</th></tr>
        </thead>
        <tbody>
          {filteredUsers.slice((usersPage - 1) * USERS_PER_PAGE, usersPage * USERS_PER_PAGE).map(user => {
            const self = user.id === currentUserId;
            const canEdit = admin && !self;
            const draft = canEdit && editor?.id === user.id ? editor : null;
            const chat = telegramProfileUrl(user.telegramUsername);
            const learning = user.learning;
            const pct = learning?.viewedPct ?? 0;
            return (
              <tr key={user.id} className="team-card">
                <td className="team-person">
                  {canEdit && (
                    <input type="checkbox" aria-label={`Вибрати ${user.name}`} checked={selected.has(user.id)}
                      onChange={e => toggle(user.id, e.target.checked)} disabled={busy} />
                  )}
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                  <div>
                    <Link href={`/admin/users/${user.id}`} className="team-name" title="Дані та доступ">
                      <span>{user.name}</span> <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                    <small>{user.email}</small>
                    <small>{user.position}</small>
                  </div>
                </td>
                <td className="team-work">
                  <span className="team-status" data-active={user.isActive}>
                    {user.isActive ? "Активний" : "Неактивний"}
                  </span> · {roles[user.role]}
                  <small>{[user.department, user.store].filter(Boolean).join(" · ")}</small>
                  <small>Реєстрація · {formatDate(user.createdAt)}</small>
                </td>
                <td className="team-study">
                  <div>
                    <strong>{String(pct).replace(".", ",")}% <span>переглянуто</span></strong>
                    <span>Завершено {learning?.completed ?? 0} із {learning?.total ?? 0}</span>
                  </div>
                  <div className="team-track" role="progressbar" aria-label={`Переглянуто матеріалу · ${user.name}`}
                    aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <small>{learning?.lastViewed ? `Останній перегляд · ${learning.lastViewed}` : "Ще немає переглядів"}</small>
                  {quizzesEnabled && <small>Тестових спроб · {user._count.attempts ?? 0}</small>}
                </td>
                <td className="team-actions">
                  {chat && (
                    <a href={chat} target="_blank" rel="noopener noreferrer" className="team-chat"
                      title={`Написати @${user.telegramUsername}`} aria-label={`Написати в Telegram · ${user.name} (@${user.telegramUsername})`}>
                      <Send size={15} aria-hidden="true" /> Telegram
                    </a>
                  )}
                  {admin && (
                    <Link href={`/admin/users/${user.id}/profile`} aria-label={`Навчальний профіль · ${user.name}`} title="Навчальний профіль">
                      <GraduationCap size={18} aria-hidden="true" /><span>Навчання</span>
                    </Link>
                  )}
                  {canEdit ? (
                    <button type="button" disabled={busy} aria-label={`Керування доступом · ${user.name}`}
                      aria-expanded={Boolean(draft)} aria-controls={`access-${user.id}`}
                      onClick={() => setEditor(draft ? null : { id: user.id, role: user.role, isActive: user.isActive })}>
                      Доступ <ChevronDown size={14} aria-hidden="true" />
                    </button>
                  ) : (
                    <Link href={`/admin/users/${user.id}`}><UserRound size={15} aria-hidden="true" />{self ? "Мої дані" : "Профіль"}</Link>
                  )}
                </td>
                <td className="team-editor" id={`access-${user.id}`} hidden={!draft}>
                  {draft && (
                    <>
                      <Link href={`/admin/users/${user.id}#profile-data`}>Редагувати дані <ArrowUpRight size={14} /></Link>
                      <select aria-label={`Роль · ${user.name}`} value={draft.role} disabled={busy}
                        onChange={event => setEditor({ ...draft, role: event.target.value as Role })}>
                        {Object.entries(roles).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                      </select>
                      <label>
                        <input type="checkbox" checked={draft.isActive} disabled={busy}
                          onChange={event => setEditor({ ...draft, isActive: event.target.checked })} />
                        Активний акаунт
                      </label>
                      <button type="button" className="desk-button primary" onClick={() => saveUser({ ...user, ...draft })}
                        disabled={busy || (draft.role === user.role && draft.isActive === user.isActive)}>
                        <ShieldCheck size={15} aria-hidden="true" /> Зберегти
                      </button>
                      <button type="button" className="desk-button" disabled={busy} onClick={() => setEditor(null)}>Скасувати</button>
                      <button type="button" className="desk-button team-delete" onClick={() => deleteUser(user.id, user.name)} disabled={busy}>Видалити</button>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {filteredUsers.length === 0 && (
        <div className="team-empty">
          <Users size={24} aria-hidden="true" />
          <p>{hasFilters ? "За цими умовами працівників не знайдено" : "У команді ще немає працівників"}</p>
          {hasFilters && <button type="button" className="desk-button" onClick={clearFilters}>Показати всіх</button>}
        </div>
      )}

      {filteredUsers.length > 0 && (
        <p className="team-totals">
          Почали навчання · {filteredUsers.filter(user => user.learning && user.learning.stage !== "new").length}
          <span>Записів прогресу · {filteredUsers.reduce((sum, user) => sum + user._count.progresses, 0)}</span>
          {quizzesEnabled && <span>Тестових спроб · {filteredUsers.reduce((sum, user) => sum + (user._count.attempts ?? 0), 0)}</span>}
        </p>
      )}

      {/* Pagination */}
      {filteredUsers.length > USERS_PER_PAGE && (
        <div className="admin-pages flex-wrap">
          <p className="text-xs text-slate-500">
            {filteredUsers.length} · стор. {usersPage} з {Math.ceil(filteredUsers.length / USERS_PER_PAGE)}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setUsersPage((p) => Math.max(1, p - 1))} disabled={usersPage === 1} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 disabled:opacity-40">← Назад</button>
            {Array.from({ length: Math.min(5, Math.ceil(filteredUsers.length / USERS_PER_PAGE)) }, (_, i) => {
              const total = Math.ceil(filteredUsers.length / USERS_PER_PAGE);
              const p = Math.max(1, Math.min(usersPage - 2, total - 4)) + i;
              if (p > total) return null;
              return (
                <button key={p} type="button" onClick={() => setUsersPage(p)} className={`focus-ring rounded-full border px-3 py-1.5 text-xs font-semibold ${p === usersPage ? "border-[rgba(40,178,158,0.28)] bg-[rgba(40,178,158,0.12)] text-[color:var(--brand-strong)]" : "border-white/10 bg-white/[0.03] text-slate-400"}`}>{p}</button>
              );
            })}
            <button type="button" onClick={() => setUsersPage((p) => Math.min(Math.ceil(filteredUsers.length / USERS_PER_PAGE), p + 1))} disabled={usersPage >= Math.ceil(filteredUsers.length / USERS_PER_PAGE)} className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 disabled:opacity-40">Далі →</button>
          </div>
        </div>
      )}
    </div>
  );
}
