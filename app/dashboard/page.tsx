import { quizzesEnabled } from "@/lib/lesson-mode";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, BarChart3, BookOpenCheck, CalendarDays, Clock3, RotateCcw, Sparkles } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { SavedProvider, SavedMenu, SaveButton } from "@/components/home/SavedMaterials";
import { ActivityRings } from "@/components/home/ActivityRings";
import { ProductStory } from "@/components/home/ProductStory";
import { ModuleArtwork } from "@/components/home/ModuleArtwork";
import { QuickPractice } from "@/components/home/QuickPractice";
import { LearningPulse } from "@/components/home/LearningPulse";
import { LearningDirections } from "@/components/home/LearningDirections";
import { TeamLeaderboard } from "@/components/home/TeamLeaderboard";
import { getActivityDay } from "@/lib/activity-days";
import { requireAuthPageUser } from "@/lib/guards";
import { getDashboardData } from "@/lib/queries";
import { cn, formatDate } from "@/lib/ui";
import styles from "./home.module.css";

export const metadata: Metadata = { title: "Головна | Портал навчання" };

function getGreetingName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 3) return parts[1];
  return parts[0] ?? fullName;
}

export default async function HomePage() {
  const user = await requireAuthPageUser();
  const data = await getDashboardData(user.id, user.department);
  const firstVisit = !data.resumeVisit && data.totalModules > 0 && data.completedModules === 0 && data.inProgressModules === 0 && data.activeDaysLast14 === 0;
  const overview = data.learningOverview ?? { brands: [], recommendations: [] };
  const openAssignments = data.assignments.filter((item) => !item.isCompleted);
  const overdue = openAssignments.find((item) => item.isOverdue);
  const dueSoon = openAssignments.find((item) => item.isDueSoon);
  const featuredAssignment = overdue ?? dueSoon ?? (data.continueModule ? null : openAssignments[0]) ?? null;
  const allComplete = data.totalModules > 0 && data.completedModules === data.totalModules;
  const firstRecommendation = !featuredAssignment && !data.continueModule && !allComplete
    ? overview.recommendations.find(item => item.reason === "next") : null;
  const featuredId = featuredAssignment?.moduleId ?? data.continueModule?.id ?? firstRecommendation?.id;
  const featuredProgress = featuredAssignment?.progress.progressPct ?? firstRecommendation?.progressPct ?? data.continueModuleProgress ?? 0;
  const featuredBrand = featuredAssignment?.brand.name ?? data.continueModule?.category.brand.name ?? firstRecommendation?.category.brand.name;
  const featuredCategory = featuredAssignment?.category.name ?? data.continueModule?.category.name ?? firstRecommendation?.category.name;
  const featuredDuration = featuredAssignment?.durationMin ?? data.continueModule?.durationMin ?? firstRecommendation?.durationMin;
  const suggestion = overview.recommendations.find(item => item.id === featuredId);
  const needsReview = quizzesEnabled && (suggestion?.reason === "review" || (featuredId !== undefined && data.reviewModuleIds.includes(featuredId)));
  const quizReady = quizzesEnabled && !needsReview && featuredProgress >= 100 && (
    (data.continueModule?.id === featuredId && (data.continueModule?._count.questions ?? 0) > 0)
    || suggestion?.quizReady || featuredAssignment?.hasQuiz
  );
  const featuredTitle = featuredAssignment?.title ?? data.continueModule?.title ?? firstRecommendation?.title
    ?? (allComplete ? "Ви завершили всі модулі" : data.totalModules > 0 ? "Оберіть наступний матеріал" : "Матеріали незабаром з’являться");
  const place = data.continuePlace;
  const resumeCopy = place
    ? "Тема " + place.topic + " із " + place.count + (place.productName ? " · " + place.productName : "")
      + (data.continueModuleRemainingMin ? " · Ще ≈ " + data.continueModuleRemainingMin + " хв" : "")
    : "Продовжте з місця, де зупинилися.";
  const featuredDescription = needsReview ? "Перегляньте тему ще раз, щоб розібрати помилки в тесті."
    : quizReady ? "Матеріал переглянуто. Залишилося перевірити знання."
    : overdue ? "Термін виконання минув. Поверніться до призначеного модуля."
    : dueSoon ? "Завершіть модуль до вказаної дати."
    : featuredAssignment ? "Цей модуль є у вашому плані навчання."
    : data.continueModule ? resumeCopy
    : firstRecommendation ? "Почніть із цієї теми або виберіть іншу в каталозі."
    : allComplete ? "Поверніться до матеріалів, коли потрібно освіжити знання."
    : data.totalModules > 0 ? "Знайдіть потрібний бренд або напрямок у каталозі."
    : "Загляньте пізніше, щоб почати навчання.";
  const resumeHash = (pct: number) => pct > 0 && pct < 100 ? "#resume" : "";
  const returnToLesson = data.resumeVisit && featuredId === data.continueModule?.id && featuredProgress < 100;
  const featuredHref = (featuredId ? "/module/" + featuredId + (quizReady ? "/quiz" : returnToLesson ? "#resume" : resumeHash(featuredProgress)) : "/brands") as Route;
  const featuredCta = featuredId ? needsReview ? "Повторити матеріал" : quizReady ? "Перейти до тесту" : featuredProgress > 0 || returnToLesson ? "Продовжити навчання" : "Почати модуль"
    : allComplete ? "Повторити матеріали" : "Відкрити каталог";
  const remainingAssignments = openAssignments.filter((item) => item.moduleId !== featuredId);
  const assignedIds = new Set(remainingAssignments.slice(0, 3).map(item => item.moduleId));
  const repeat = data.revisit;
  const recommendations = [...overview.recommendations, ...(!quizzesEnabled && repeat && !overview.recommendations.some(item => item.id === repeat.id)
    ? [{ ...repeat, reason: "refresh" as const, quizReady: false, progressPct: 100 }] : [])].filter(item => item.id !== featuredId && !assignedIds.has(item.id) && (quizzesEnabled || item.reason !== "review"));
  const progressPct = Math.min(100, Math.max(0, data.viewedPct ?? data.progressPct));
  const now = new Date();
  const activityDay = getActivityDay(now);
  const practiceIndex = Math.floor(Date.parse(activityDay + "T00:00:00Z") / 86_400_000);
  const today = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long", timeZone: "Europe/Kyiv" }).format(now);
  const hour = Number(new Intl.DateTimeFormat("uk-UA", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Kyiv" }).format(now));
  const greeting = hour < 5 ? "Доброї ночі!" : hour < 12 ? "Доброго ранку!" : hour < 18 ? "Добрий день!" : "Добрий вечір!";
  const metrics = [
      {
        icon: BarChart3,
        label: "Середній результат",
        value: data.averageQuizScore !== null ? data.averageQuizScore + "%" : "—",
        note: data.averageQuizScore !== null ? "Найкращі спроби за модулями" : "Після першого тесту"
      },
      { icon: Award, label: "Сертифікати", value: data.certificatesCount, note: "За успішні тести" },
    { icon: CalendarDays, label: "Активні дні", value: data.activeDaysLast14 + " / 14", note: "За останні два тижні" }
  ];

  const showDevices = (data.showcase?.includeDevices ?? true) && overview.brands.some(brand => brand.name === "Apple");
  const showStory = showDevices || !!data.showcase?.slides.length;

  return (
    <PortalShell user={user}>
      <SavedProvider initial={data.saved ?? []}>
      <div className={styles.home} data-dashboard>
        <header className={styles.header}>
          <div>
            <p className={styles.headerEyebrow}><span aria-hidden="true" />{user.firstName?.trim() || getGreetingName(user.name)} · Моє навчання</p>
            <h1>{data.totalModules ? greeting : "Головна"}</h1>
          </div>
          <div className={styles.headerActions} data-devices={showStory || undefined}>
            <p className={styles.date}><CalendarDays size={14} aria-hidden="true" />{today}</p>
            <SavedMenu />
            {showStory && <a href="#product-story" className={cn("focus-ring", styles.newLink)}>Новинки</a>}
            <Link href="/brands" className={cn("focus-ring", styles.catalogLink)}>
              Усі матеріали <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <section className={styles.learningGrid} aria-label="Навчання та прогрес">
          <article data-feature="" className={cn(styles.panel, styles.feature, overdue && styles.featureUrgent)}>
            <div className={styles.featureCopy}>
              <div className={styles.featureTop}>
                <span className={styles.eyebrow}><BookOpenCheck size={15} aria-hidden="true" />{firstVisit ? "З чого почати" : featuredAssignment ? "Призначено вам" : data.continueModule ? "Продовжити урок" : "Наступний крок"}</span>
                {featuredAssignment?.dueAt ? (
                  <span className={cn(styles.badge, overdue && styles.overdueBadge)}>
                    {overdue ? "Термін минув · " : "До "}{formatDate(featuredAssignment.dueAt)}
                  </span>
                ) : quizReady ? <span className={styles.badge}>Матеріал переглянуто</span> : null}
              </div>
              <h2 className={styles.featureTitle}>{featuredTitle}</h2>
              {featuredId && (
                <div className={styles.moduleMeta}>
                  <span>{featuredBrand} · {featuredCategory}</span>
                  <span><Clock3 size={13} aria-hidden="true" />{featuredDuration} хв</span>
                </div>
              )}
              <p className={styles.featureDescription}>{featuredDescription}</p>
              {featuredId && featuredProgress > 0 && (
                <div className={styles.materialProgressWrap}>
                  <div className={styles.materialProgress}><span>Переглянуто матеріалу</span><strong>{featuredProgress}%</strong></div>
                  <div className={styles.materialTrack} aria-hidden="true"><span style={{ width: Math.min(100, Math.max(0, featuredProgress)) + "%" }} /></div>
                </div>
              )}
              <div className={styles.featureActions}>
              <Link href={featuredHref} prefetch={false} className={cn("focus-ring", styles.primaryButton)}>
                {featuredCta}<ArrowRight size={17} aria-hidden="true" />
              </Link>
              {featuredId && <SaveButton compact item={{ moduleId: featuredId, anchor: "", title: "", lesson: featuredTitle, brand: featuredBrand ?? "" }} />}
              </div>
              {firstVisit ? (
                <details className={styles.guide}>
                  <summary>Як проходити навчання?</summary>
                  <p>{quizzesEnabled ? "Відкрийте модуль і перегляньте матеріал. Якщо є тест, на його сторінці ви побачите прохідний бал і кількість спроб. Прогрес і сертифікати зберігаються у профілі." : "Перегляньте всі теми уроку. Коли прогрес досягне 100%, модуль завершиться автоматично. Продовжити читання можна з першої непрочитаної теми."}</p>
                </details>
              ) : quizzesEnabled && (
                <p className={styles.weeklyNote}><CalendarDays size={13} aria-hidden="true" />Завершено за 7 днів <strong>{data.completedLast7Days ?? 0}</strong></p>
              )}
            </div>
            <ModuleArtwork brand={featuredBrand} category={featuredCategory} title={featuredTitle} featured complete={allComplete} />
          </article>

          {!quizzesEnabled ? <ActivityRings viewed={progressPct} total={data.totalModules} complete={data.completedModules}
            queue={data.readingQueue ?? []} minutes={data.learnedMinutes ?? 0} hasBrands={overview.brands.length > 0}
            days={data.monthlyActivity ?? data.weeklyActivity} streak={data.streak ?? 0}
            week={{ lessons: data.completedLast7Days ?? 0, minutes: data.completedMinutesLast7Days ?? 0 }}
            month={{ lessons: data.completedLast30Days ?? 0, minutes: data.completedMinutesLast30Days ?? 0 }} />
            : <article className={cn(styles.panel, styles.progressPanel)}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.eyebrow}>Ваш прогрес</h2>
              <Link href="/profile" className={cn("focus-ring", styles.iconLink)} aria-label="Прогрес і досягнення у профілі"><ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            <div className={styles.progressSummary}>
              <div className={styles.progressRing}
                role="progressbar" aria-label="Переглянуто матеріалів каталогу" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct}>
                <svg className={styles.meter} viewBox="0 0 160 160" aria-hidden="true">
                  <defs>
                    <linearGradient id="completion" x1="0" y1="1" x2="1" y2="0">
                      <stop stopColor="#35c9bc" /><stop offset="1" stopColor="#a2ffe1" />
                    </linearGradient>
                  </defs>
                  <circle cx="80" cy="80" r="76" strokeWidth="4" strokeDasharray="1 3" pathLength="240" />
                  <circle cx="80" cy="80" r="64" strokeWidth="11" />
                  {progressPct > 0 && <circle className={styles.fill} cx="80" cy="80" r="64" strokeWidth="11" stroke="url(#completion)"
                    pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progressPct} strokeLinecap="round" />}
                </svg>
                <div className={styles.progressValue} data-fraction={!Number.isInteger(progressPct)}>{progressPct.toLocaleString("uk-UA")}<span>%</span><small>переглянуто</small></div>
              </div>
              <dl className={styles.progressDetails}>
                <div><dt><span className={styles.completedDot} />Завершено</dt><dd>{data.completedModules}<small> / {data.totalModules}</small></dd></div>
                <div><dt><span className={styles.inProgressDot} />У процесі</dt><dd>{data.inProgressModules}</dd></div>
              </dl>
            </div>
            <p className={styles.progressDescription}>Залишилося модулів: {Math.max(data.totalModules - data.completedModules, 0)}</p>
            <section className={styles.stats} aria-label="Показники навчання">
              {metrics.map((stat) => {
                const Icon = stat.icon;
                return (
                  <article key={stat.label} className={styles.stat}>
                    <Icon size={16} className={styles.statIcon} aria-hidden="true" />
                    <p className={styles.statValue}>{stat.value}</p>
                    <h2>{stat.label}</h2>
                    <p className={styles.statNote}>{stat.note}</p>
                  </article>
                );
              })}
            </section>
          </article>}
        </section>

        {remainingAssignments.length > 0 && (
          <section className={styles.panel} aria-labelledby="home-assignments-title">
            <div className={styles.sectionHeader}>
              <div><p className={styles.eyebrow}>Ваш план</p><h2 id="home-assignments-title">Призначені вам</h2></div>
              <Link href="/profile" className={cn("focus-ring", styles.textLink)}>Усі призначення<ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
            <div className={styles.assignmentList}>
              {remainingAssignments.slice(0, 3).map((assignment) => (
                <Link key={assignment.id} href={("/module/" + assignment.moduleId + resumeHash(assignment.progress.progressPct)) as Route}
                  className={cn("focus-ring", styles.assignment, assignment.isOverdue && styles.assignmentOverdue)}>
                  <span className={styles.assignmentDot} aria-hidden="true" />
                  <div className={styles.assignmentVisual}>
                    <ModuleArtwork brand={assignment.brand.name} category={assignment.category.name} title={assignment.title} />
                  </div>
                  <div className={styles.rowCopy}>
                    <h3>{assignment.title}</h3>
                    <p>{assignment.brand.name} · {assignment.durationMin} хв
                      {assignment.dueAt ? " · До " + formatDate(assignment.dueAt) : ""}
                    </p>
                  </div>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </div>
            {remainingAssignments.length > 3 && <p className={styles.moreNote}>Ще {remainingAssignments.length - 3} — у вашому профілі.</p>}
          </section>
        )}

        {recommendations.length > 0 && <section className={styles.recommendations} aria-labelledby="home-recommendations-title">
          <div className={styles.sectionHeader}>
            <h2 id="home-recommendations-title">Далі у вашому маршруті</h2>
          </div>
          <div className={styles.recommendationGrid}>
            {recommendations.map(item => (
              <Link key={item.id} href={("/module/" + item.id + (quizzesEnabled && item.quizReady && item.reason === "continue" ? "/quiz" : resumeHash(item.progressPct))) as Route}
                data-recommendation="" className={cn("focus-ring", styles.recommendation, (item.reason === "review" || item.reason === "refresh") && styles.reviewRecommendation)}>
                <ModuleArtwork brand={item.category.brand.name} category={item.category.name} title={item.title} />
                <div className={styles.recommendationCopy}>
                  <div className={styles.recommendationTop}>
                    <span>{item.reason === "continue" ? <BookOpenCheck size={14} aria-hidden="true" /> : item.reason === "review" || item.reason === "refresh" ? <RotateCcw size={14} aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
                      {item.reason === "continue" ? quizzesEnabled && item.quizReady ? "Готово до тесту" : "Продовжити" : item.reason === "review" ? "Закріпити знання" : item.reason === "refresh" ? item.updated ? "Оновлено" : "Час повторити" : "Нова тема"}</span>
                  </div>
                  <h3>{item.title}</h3>
                  {item.reason === "continue" && <p className={styles.recommendationReason}>{item.progressPct}% матеріалу вже переглянуто</p>}
                  <footer><span><Clock3 size={12} aria-hidden="true" />{item.durationMin} хв</span><ArrowRight size={15} aria-hidden="true" /></footer>
                </div>
              </Link>
            ))}
          </div>
        </section>}

        {showStory && <ProductStory key={JSON.stringify(data.showcase)} showcase={data.showcase && { ...data.showcase, includeDevices: showDevices }} />}
        <LearningDirections brands={overview.brands} />

        <section className={quizzesEnabled ? styles.exploreGrid : undefined} aria-label={quizzesEnabled ? "Мініпрактика та навчальна активність" : "Навчальна активність"}>
          {quizzesEnabled && <QuickPractice key={activityDay} initialIndex={practiceIndex} />}
          <LearningPulse days={data.weeklyActivity} />
        </section>

        <section className={cn(styles.panel, styles.catalogPanel)} aria-labelledby="home-materials-title">
          <div className={styles.sectionHeader}>
            <div><p className={styles.eyebrow}>Знайдіть свою тему</p><h2 id="home-materials-title">Останні матеріали</h2></div>
            <Link href="/brands" className={cn("focus-ring", styles.iconLink)} aria-label="Усі навчальні матеріали">
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.materialList}>
            {data.newMaterials.slice(0, 3).map((item, index) => (
              <Link key={item.id} href={("/module/" + item.id) as Route} className={cn("focus-ring", styles.material)}>
                <ModuleArtwork brand={item.category.brand.name} category={item.category.name} title={item.title} number={index + 1} />
                <div className={styles.rowCopy}>
                  <p className={styles.materialBrand}>{item.category.brand.name}{item.updatedAt && (item.updatedAt.getTime() - item.createdAt.getTime() > 60000 ? " · Оновлено " : " · Додано ") + formatDate(item.updatedAt)}</p>
                  <h3>{item.title}</h3>
                  <p><Clock3 size={12} aria-hidden="true" />{item.durationMin} хв</p>
                </div>
                <span className={styles.materialArrow}><ArrowUpRight size={17} aria-hidden="true" /></span>
              </Link>
            ))}
            {data.newMaterials.length === 0 && <p className={styles.empty}>Нових матеріалів поки немає.</p>}
          </div>
        </section>

        <TeamLeaderboard entries={data.leaderboard} currentUserId={user.id} />
      </div>
      </SavedProvider>
    </PortalShell>
  );
}
