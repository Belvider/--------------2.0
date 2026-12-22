import Link from "next/link";
import type { Route } from "next";
import {
  ArrowUpRight, ArrowRight, BookOpen, Check, ChevronRight, CircleAlert, Clock3,
  Download, FilePenLine, Images, Layers, Shield, UserRoundPlus, Users, Target
} from "lucide-react";
import { requireAdminOrManagerPageUser } from "@/lib/guards";
import { getAdminOverview } from "@/lib/queries";
import { formatDate } from "@/lib/ui";
import { quizzesEnabled } from "@/lib/lesson-mode";

const roleNames = { ADMIN: "Адміністратор", MANAGER: "Менеджер", SELLER: "Продавець" };

export default async function AdminPage() {
  const user = await requireAdminOrManagerPageUser();
  const data = await getAdminOverview();
  const admin = user.role === "ADMIN";
  const alerts = data.actionCenter;
  const share = data.totalProgressRecords ? Math.round(100 * data.completed / data.totalProgressRecords) : 0;
  const actions = [
    { label: "Прострочені призначення", count: alerts.overdueAssignmentsCount, href: "/admin/assignments?deadline=overdue", icon: CircleAlert, tone: "red" },
    { label: "Термін спливає", count: alerts.dueSoonAssignmentsCount, href: "/admin/assignments?deadline=soon", icon: Clock3, tone: "gold" },
    { label: "Чернетки модулів", count: alerts.draftModulesCount, href: "/admin/content?status=draft", icon: FilePenLine, tone: "blue" },
    { label: "Неактивні акаунти", count: alerts.inactiveUsersCount, href: "/admin/users?status=inactive", icon: Users, tone: "blue" },
    { label: "Невдалі входи за 7 днів", count: alerts.failedLoginAttemptsLast7Days, href: "/admin/audit", icon: Shield, tone: "gold" },
    ...(quizzesEnabled ? [{ label: "Модулі без тестів", count: alerts.modulesWithoutQuestionsCount, href: "/admin/content", icon: BookOpen, tone: "blue" }] : [])
  ];
  const outstanding = actions.filter(item => item.count > 0);
  const stats = [
    { label: "Активні працівники", value: data.activeUsersCount, note: `Усього ${data.usersCount} · Нових за 30 днів ${data.newUsersLast30Days}`, href: "/admin/users", icon: Users },
    { label: "Опубліковані модулі", value: data.modulesCount, note: `Брендів ${data.brandCount} · Категорій ${data.categoryCount}`, href: "/admin/content", icon: Layers },
    { label: "Завершено модулів", value: data.completed, note: `У процесі ${data.inProgress} · Сертифікатів ${data.certificatesCount}`, href: "/admin/reports", icon: Check }
  ];

  return (
    <div className="admin-overview">
      <header className="admin-heading">
        <div>
          <p className="admin-caption">{admin ? "Адміністратор" : "Менеджер"} · {user.name}</p>
          <h1>Огляд навчання</h1>
        </div>
        <div className="admin-buttons">
          <a className="focus-ring desk-button" href="/api/admin/export"><Download size={16} />Прогрес у CSV</a>
          <Link className="focus-ring desk-button primary" href="/admin/assignments"><Target size={17} />Призначення</Link>
        </div>
      </header>
      <div className="desk-stats">
        {stats.map(({ label, value, note, href, icon: Icon }) => (
          <Link key={href} href={href as Route} className="focus-ring desk-stat">
            <span><Icon size={18} />{label}<ArrowUpRight size={16} /></span>
            <strong>{value.toLocaleString("uk-UA")}</strong>
            <small>{note}</small>
          </Link>
        ))}
      </div>
      <div className="desk-grid">
        <section className="desk-panel desk-attention">
          <div className="desk-title"><h2>Потребує уваги</h2><span>{outstanding.length} з {actions.length}</span></div>
          {!outstanding.length && <p className="desk-clear"><Check size={18} />Усе в порядку. Термінових справ немає.</p>}
          {actions.map(({ label, count, href, icon: Icon, tone }) => (
            <Link key={label} href={href as Route} className="desk-row focus-ring" data-tone={count ? tone : undefined}>
              <Icon size={17} /><span>{label}</span><b>{count}</b><ChevronRight size={16} />
            </Link>
          ))}
        </section>
        <section className="desk-panel">
          <div className="desk-title"><h2>Швидкі дії</h2></div>
          <div className="desk-links">
            {admin && <Link href="/admin/users?create=1" className="focus-ring"><UserRoundPlus />Додати працівника</Link>}
            {admin && <Link href="/admin/content?create=module" className="focus-ring"><FilePenLine />Створити модуль</Link>}
            <Link href="/admin/content" className="focus-ring"><BookOpen />Знайти матеріал</Link>
            {admin && <Link href="/admin/showcase" className="focus-ring"><Layers />Новинки на головній</Link>}
            {admin && <Link href="/admin/media" className="focus-ring"><Images />Медіабібліотека</Link>}
            {!admin && <Link href="/admin/users" className="focus-ring"><Users />Знайти працівника</Link>}
          </div>
          <Link href="/admin/reports" className="focus-ring desk-report">
            <div><strong>{data.totalProgressRecords ? share + "%" : "—"}</strong><span>Частка завершених модулів</span><ArrowRight size={17} /></div>
            <div className="desk-progress"><span style={{ width: share + "%" }} /></div>
            <small>{data.totalProgressRecords ? `${data.completed} із ${data.totalProgressRecords} записів навчання` : "Ще немає даних про навчання"}</small>
          </Link>
        </section>
        <section className="desk-panel">
          <div className="desk-title"><h2>Остання активність</h2><Link href="/admin/reports">Звіти <ArrowRight size={15} /></Link></div>
          {data.recentActivity.slice(0, 5).map(entry => (
            <Link href={`/admin/users/${entry.user.id}`} key={entry.id} className="desk-row focus-ring">
              <span>{entry.user.name}<small>{entry.module.title}</small></span>
              <b>{entry.progressPct}%<small>{formatDate(entry.lastSeenAt)}</small></b>
            </Link>
          ))}
          {!data.recentActivity.length && <p className="desk-empty">Тут з’явиться прогрес працівників, коли вони відкриють перші уроки.</p>}
        </section>
        <section className="desk-panel">
          <div className="desk-title"><h2>Нові працівники</h2><Link href="/admin/users">Команда <ArrowRight size={15} /></Link></div>
          {data.recentUsers.slice(0, 5).map(person => (
            <Link key={person.id} href={`/admin/users/${person.id}`} className="desk-row focus-ring">
              <i>{person.name.charAt(0)}</i>
              <span>{person.name}<small>{person.department} · {roleNames[person.role]}</small></span>
              <small>{formatDate(person.createdAt)}</small>
            </Link>
          ))}
          {!data.recentUsers.length && <p className="desk-empty">Працівників ще немає.</p>}
        </section>
      </div>
      <div className="desk-footnote">
        <Link href="/admin/users">Адміністратори · {data.adminsCount}　 Менеджери · {data.managersCount}　 Продавці · {data.sellersCount}</Link>
        <Link href="/admin/audit">Успішних входів за 7 днів · {data.successfulLoginAttemptsLast7Days}</Link>
        {quizzesEnabled && <Link href="/admin/reports">Спроб · {data.attemptsCount}　 Середній бал · {data.averageScore}%</Link>}
        <Link href="/brands">Відкрити портал <ArrowUpRight size={15} /></Link>
      </div>
    </div>
  );
}
