import { quizzesEnabled } from "@/lib/lesson-mode";
import Link from "next/link";
import type { Route } from "next";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { ProfileJourney } from "@/components/profile/ProfileJourney";
import { profileInsights } from "@/lib/profile-insights";
import { ArrowRight, Award, BookOpenCheck, CheckCircle2, ChevronDown, ClipboardList, Clock3, FileBadge2, Flame, Layers3, Target, TrendingUp } from "lucide-react";
import { TelegramContact } from "@/components/profile/TelegramContact";
import { ProfileIdentityCard } from "@/components/profile/ProfileIdentityCard";
import { ProfileHistory } from "@/components/profile/ProfileHistory";
import type { getProfileData } from "@/lib/queries";
import { getActivityDay } from "@/lib/activity-days";
import { getQuizStatistics } from "@/lib/learning-statistics";
import { formatDate } from "@/lib/ui";
import styles from "@/app/profile/profile.module.css";

function pluralize(value: number, one: string, few: string, many: string) {
  const mod10 = value % 10, mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
function formatMinutes(value: number) {
  const minutes = Math.max(0, Math.round(value));
  if (minutes < 60) return `${minutes} хв`;
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return rest ? `${hours} год ${rest} хв` : `${hours} год`;
}
function timestamp(value: Date | string | null | undefined) {
  return value ? new Date(value instanceof Date ? value.getTime() : value).getTime() : 0;
}
function iso(value: Date | string | null | undefined) {
  return value ? new Date(timestamp(value)).toISOString() : null;
}

type LearningProfileProps = {
  profile: Awaited<ReturnType<typeof getProfileData>>;
  isOwnProfile?: boolean;
};

export function LearningProfile({ profile, isOwnProfile = true }: LearningProfileProps) {
  if (!profile.user) return null;

  const publishedIds = new Set(profile.publishedModules.map(module => module.id));
  const progress = profile.progressList.filter(entry => publishedIds.has(entry.moduleId));
  const attempts = quizzesEnabled ? profile.attempts.filter(entry => publishedIds.has(entry.moduleId)) : [];
  const completed = progress.filter(entry => entry.status === "COMPLETED");
  const inProgress = progress.filter(entry => entry.status === "IN_PROGRESS").sort((a, b) => timestamp(b.lastSeenAt) - timestamp(a.lastSeenAt));
  const total = profile.publishedModules.length;
  const progressPct = total ? Math.min(100, Math.round(completed.length / total * 100)) : 0;
  const stats = getQuizStatistics(attempts);
  const nominalMinutes = progress.reduce((sum, entry) => sum + (entry.status === "COMPLETED" ? entry.module.durationMin : Math.round(entry.module.durationMin * Math.max(0, Math.min(100, entry.progressPct)) / 100)), 0);
  const today = getActivityDay();
  const insights = profileInsights(profile.publishedModules, progress, profile.activityDays, today);
  const { streak } = insights;
  const openAssignments = profile.assignments.filter(item => !item.isCompleted).sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue) || Number(b.required) - Number(a.required) || (timestamp(a.dueAt) || Infinity) - (timestamp(b.dueAt) || Infinity));
  const latestAttempts = [...attempts].sort((a, b) => timestamp(b.attemptedAt) - timestamp(a.attemptedAt));
  const review = latestAttempts.find(item => !item.passed && !attempts.some(other => other.moduleId === item.moduleId && other.passed));
  const assignment = openAssignments[0], continuing = inProgress[0];
  const next = assignment ? {
    title: assignment.title, brand: assignment.brand.name, durationMin: assignment.durationMin, href: `/module/${assignment.moduleId}` as const,
    label: assignment.isOverdue ? "Призначення потребує уваги" : isOwnProfile ? "Ваше призначення" : "Призначений модуль", action: isOwnProfile ? assignment.progress.status === "IN_PROGRESS" ? "Продовжити модуль" : "Відкрити модуль" : "Відкрити матеріал",
    detail: assignment.dueAt ? `${assignment.isOverdue ? "Термін минув" : "Виконати до"}: ${formatDate(assignment.dueAt)}` : isOwnProfile ? "Модуль у вашій навчальній траєкторії." : "Модуль у навчальній траєкторії користувача."
  } : review ? {
    title: review.module.title, brand: review.module.category.brand.name, durationMin: review.module.durationMin, href: `/module/${review.moduleId}` as const,
    label: isOwnProfile ? "Закріпіть знання" : "Матеріал для повторення", action: isOwnProfile ? "Повторити матеріал" : "Відкрити матеріал", detail: `Останній результат цього модуля — ${Math.round(review.score)}%.${isOwnProfile ? " Перегляньте матеріал перед наступною спробою." : " Успішної спроби ще немає."}`
  } : continuing ? {
    title: continuing.module.title, brand: continuing.module.category.brand.name, durationMin: continuing.module.durationMin, href: `/module/${continuing.moduleId}` as const,
    label: isOwnProfile ? "Продовжуйте з місця зупинки" : "Незавершений модуль", action: isOwnProfile ? "Продовжити модуль" : "Відкрити матеріал", detail: `${continuing.progressPct}% матеріалу вже переглянуто.`
  } : null;

  const nextId = assignment?.moduleId ?? review?.moduleId ?? continuing?.moduleId;
  const art = insights.lessons.find(item => item.id === nextId) ?? insights.lessons[0];
  const awards = profile.badges.length > 0 && <section className={styles.panel}><header className={styles.sectionHeader}><h2>Здобуті відзнаки</h2><Award className="size-4 text-[#d9c69e]" aria-hidden="true" /></header><div className={styles.badges}>{profile.badges.map(entry => <span key={entry.id} className={styles.badge} title={entry.badge.description}>{entry.badge.icon && <span aria-hidden="true">{entry.badge.icon}</span>}{entry.badge.name}</span>)}</div></section>;
  return <div className={styles.profile} data-profile="">
      <ProfileIdentityCard
        editable={isOwnProfile}
        user={{ name: profile.user.name, email: profile.user.email, avatarUrl: profile.user.avatarUrl, position: profile.user.position, department: profile.user.department, store: profile.user.store }}
        contact={<TelegramContact key={profile.user.telegramUsername} username={profile.user.telegramUsername} editable={isOwnProfile} />}
      />
      {quizzesEnabled && <section className={styles.overview} aria-label="Огляд навчання">
        <article className={`${styles.panel} ${styles.overviewPanel}`}>
          <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>Навчальний шлях</p><h2>{isOwnProfile ? "Ваш прогрес у матеріалах" : "Прогрес у матеріалах"}</h2></div><Layers3 className="size-4 text-[var(--mint)]" aria-hidden="true" /></div>
          <div className={styles.progressHeading}><div><strong>{progressPct}<small>%</small></strong><p>опублікованих модулів завершено</p></div><span className={styles.progressFraction}>{completed.length} із {total}</span></div>
          <div className={styles.rail} role="progressbar" aria-label="Завершені модулі опублікованого каталогу" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progressPct}%` }} /></div>
          <div className={styles.progressLegend}><span><strong>{inProgress.length}</strong> у процесі</span><span><strong>{Math.max(0, total - completed.length - inProgress.length)}</strong> ще не розпочато</span></div>
          <p className={styles.volume}><Clock3 className="size-3.5" aria-hidden="true" /><span><strong>Обсяг опрацьованих матеріалів — {formatMinutes(nominalMinutes)}.</strong><br />За орієнтовною тривалістю модулів, з урахуванням переглянутого прогресу.</span></p>
        </article>
        <div className={styles.metrics}>
          {[
            { Icon: TrendingUp, value: stats.testedModules ? `${stats.avgScore}%` : "—", title: "Середній результат", note: "Найкращий бал кожного модуля" },
            { Icon: Target, value: stats.testedModules ? `${stats.passRate}%` : "—", title: "Успішно складені тести", note: stats.testedModules ? `${stats.testedModules} ${pluralize(stats.testedModules, "модуль із тестом", "модулі з тестами", "модулів із тестами")}` : "Після першої спроби" },
            { Icon: FileBadge2, value: profile.certificates.length, title: "Сертифікати", note: "Усі збережені результати" },
            { Icon: Flame, value: streak, title: "Серія активності", note: streak ? `${pluralize(streak, "День", "Дні", "Днів")} поспіль` : isOwnProfile ? "Поверніться до матеріалів" : "Немає поточної серії" }
          ].map(({ Icon, value, title, note }) => <article key={title} className={styles.metric}><Icon aria-hidden="true" /><strong>{value}</strong><h3>{title}</h3><p>{note}</p></article>)}
        </div>
      </section>}
      <ProfileJourney data={insights} own={isOwnProfile} duration={formatMinutes(nominalMinutes)} awards={awards} showSummary={!quizzesEnabled}>
      <section className={styles.nextGrid} aria-label={isOwnProfile ? "Наступний крок" : "Навчальні пріоритети"}>
        <article className={`${styles.panel} ${styles.nextPanel}`}>
          <div className={styles.nextCopy}>
          <p className={styles.eyebrow}>{next?.label ?? (isOwnProfile ? completed.length ? "Продовжуйте розвиватися" : "Почнімо навчання" : "Навчальні пріоритети")}</p>
          <h2 className={styles.nextTitle}>{next?.title ?? (total ? isOwnProfile ? "Знайдіть наступний напрям для себе" : "Немає відкритих призначень чи незавершених модулів" : "Нові матеріали готуються")}</h2>
          {next ? <>
            <p className={styles.nextMeta}><span>{next.brand}</span><span>{formatMinutes(next.durationMin)} · орієнтовна тривалість</span></p>
            <p className={styles.nextDescription}>{next.detail}</p>
          </> : <p className={styles.nextDescription}>
            {isOwnProfile ? "Оберіть матеріал для читання або повторення. Прогрес зберігається автоматично."
              : "Тут можна переглянути прогрес читання та навчальні призначення користувача."}
          </p>}
          <Link href={(next ? next.href + (isOwnProfile && art?.started && !art.complete && (assignment || !review) ? "#resume" : "") : "/brands") as Route} className={`focus-ring ${styles.primaryLink}`}>{next?.action ?? "Перейти до каталогу"}<ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          {art && <div className={styles.nextArt}><ModuleArtwork brand={art.brand} category={art.category} title={art.title} /></div>}
        </article>
      </section>
      {profile.assignments.length > 0 && <details className={`${styles.panel} ${styles.assignmentDetails}`} id="profile-assignments">
        <summary className="focus-ring"><ClipboardList className="size-4" aria-hidden="true" /><span>Навчальні призначення<small>{profile.assignmentSummary.open} відкритих · {profile.assignmentSummary.completed} виконано{profile.assignmentSummary.overdue ? ` · ${profile.assignmentSummary.overdue} із простроченим терміном` : ""}</small></span><ChevronDown className="size-4" aria-hidden="true" /></summary>
        <div className={styles.assignmentRows}>{profile.assignments.map(item => <div key={item.id} className={styles.assignmentRow}>
          {item.isCompleted ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <BookOpenCheck className="size-4" aria-hidden="true" />}
          <div className={styles.rowCopy}><h3>{item.title}</h3><p>{item.brand.name} · {formatMinutes(item.durationMin)}{item.isCompleted ? " · Виконано" : item.required ? " · Обов’язковий" : ""}</p>{item.dueAt && !item.isCompleted && <p className={item.isOverdue ? styles.due : undefined}>{item.isOverdue ? "Термін минув" : "Виконати до"}: {formatDate(item.dueAt)}</p>}{item.note && <p>{item.note}</p>}</div>
          <Link href={("/module/" + item.moduleId + (isOwnProfile && !item.isCompleted && item.progress.progressPct > 0 ? "#resume" : "")) as Route} className={`focus-ring ${styles.textLink}`} aria-label={`${item.isCompleted ? "Переглянути" : "Відкрити"} модуль ${item.title}`}><ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>)}</div>
      </details>}
      </ProfileJourney>
      <ProfileHistory
        isOwnProfile={isOwnProfile}
        modules={[...progress].sort((a, b) => timestamp(b.lastSeenAt) - timestamp(a.lastSeenAt)).map(entry => ({ id: entry.id, moduleId: entry.moduleId, title: entry.module.title, brand: entry.module.category.brand.name, category: entry.module.category.name, status: entry.status, progressPct: Math.max(0, Math.min(100, entry.progressPct)), date: iso(entry.lastSeenAt ?? entry.completedAt), completed: iso(entry.completedAt), href: `/module/${entry.moduleId}` }))}
        attempts={latestAttempts.map(entry => ({ id: entry.id, moduleId: entry.moduleId, title: entry.module.title, brand: entry.module.category.brand.name, score: entry.score, passed: entry.passed, date: iso(entry.attemptedAt)!, href: `/module/${entry.moduleId}` }))}
        certificates={profile.certificates.map(entry => ({ id: entry.id, title: entry.module.title, date: iso(entry.issuedAt)!, href: `/certificate/${entry.id}` }))}
      />
    </div>;
}
