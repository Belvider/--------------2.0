const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function homeData(overrides = {}) {
  return {
    totalModules: 3, completedModules: 1, inProgressModules: 1, progressPct: 33,
    continueModule: null, continueModuleProgress: 0, activeDaysLast14: 0,
    assignments: [], newMaterials: [], leaderboard: [], averageQuizScore: null, reviewModuleIds: [],
    certificatesCount: 0,
    weeklyActivity: Array.from({ length: 7 }, (_, index) => ({
      day: `2026-10-${13 + index}`, modulesCount: 0, isToday: index === 6
    })),
    ...overrides
  };
}

function learningModule(id, title, questions = 3) {
  return { id, title, durationMin: 20, category: { name: 'iPhone', brand: { name: 'Apple' } }, _count: { questions } };
}

function assignment(moduleId, title, overrides = {}) {
  return {
    id: moduleId, moduleId, title, durationMin: 20,
    brand: { name: 'Apple' }, category: { name: 'iPhone' },
    progress: { progressPct: 20 }, dueAt: new Date('2026-10-01T10:00:00Z'),
    isCompleted: false, isOverdue: false, isDueSoon: false, ...overrides
  };
}

async function renderHome(data, quizzesEnabled = true) {
  const cache = new Map();
  const user = { id: 'home-test-user', name: 'Любарщук Олег', firstName: 'Олег', role: 'SELLER' };
  function load(relative) {
    const filename = path.resolve(__dirname, '..', relative);
    if (cache.has(filename)) return cache.get(filename).exports;
    const loaded = new Module(filename, module);
    loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename));
    cache.set(filename, loaded);
    const installed = Module.createRequire(filename);
    loaded.require = request => {
      if (request === '@/lib/lesson-mode') return { quizzesEnabled };
      if (request === '@/lib/guards') return { requireAuthPageUser: async () => user };
      if (request === '@/lib/queries') return { getDashboardData: async userId => {
        assert.equal(userId, user.id);
        return data;
      } };
      if (request === '@/components/PortalShell') return { PortalShell: ({ children }) => React.createElement('main', null, children) };
      if (request === 'next/link') return { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
      if (request.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
      if (request === '@/lib/prisma') throw new Error('Home SSR tests must not access a database');
      if (request.startsWith('@/')) {
        const relative = request.slice(2);
        return load(relative + (fs.existsSync(path.resolve(__dirname, '..', relative + '.tsx')) ? '.tsx' : '.ts'));
      }
      return installed(request);
    };
    loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true
      }
    }).outputText, filename);
    return loaded.exports;
  }
  return renderToStaticMarkup(await load('app/dashboard/page.tsx').default());
}

function primaryAction(markup) {
  const anchor = markup.match(/<a\b([^>]*class="[^"]*\bprimaryButton\b[^"]*"[^>]*)>([\s\S]*?)<\/a>/);
  assert.ok(anchor, 'the home page must offer one primary learning action');
  return { href: anchor[1].match(/href="([^"]+)"/)?.[1], content: anchor[2] };
}

test('reading mode has no quiz, practice or score prompts, even with older recommendation data', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(22, 'Телефони'), continueModuleProgress: 100,
    reviewModuleIds: [22], learnedMinutes: 50, completedLast7Days: 1,
    learningOverview: { brands: [], recommendations: [recommendation(41, 'continue', { quizReady: true })] }
  }), false);
  assert.equal(primaryAction(markup).href, '/module/22');
  assert.doesNotMatch(markup, /\/quiz|тест|мініпрактика|Середній результат/iu);
  assert.match(markup, /50 хв/);
});

test('the device story is optional and keeps the primary course action first', async () => {
  const data = homeData({ continueModule: learningModule(22, 'Мій урок'), continueModuleProgress: 30 });
  assert.doesNotMatch(await renderHome(data), /data-product-story|#product-story|3D-огляд/);
  const markup = await renderHome({ ...data, learningOverview: {
    brands: [{ id: 1, slug: 'apple', name: 'Apple', total: 3, completed: 0, viewedPct: 10 }],
    recommendations: []
  } });
  assert.equal(primaryAction(markup).href, '/module/22#resume');
  const story = markup.match(/<section[^>]*data-product-story[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(story && story.index > markup.indexOf('class="primaryButton'));
  assert.equal(story[1].match(/aria-current="true"/g)?.length, 1);
  assert.match(story[1], /aria-label="Наступний пристрій"/);
  for (const model of ['iPhone 18 Pro', 'iPhone Duo', 'AirPods Max 2', 'Apple Watch Ultra 4']) {
    assert.ok(story[1].includes('aria-label="' + model + '"'));
  }
  assert.match(story[1], /aria-label="Колір корпусу · iPhone 18 Pro"/);
  assert.match(markup, /href="#product-story"/);
  assert.doesNotMatch(markup, /3D-огляд|Огляд у 3D/);
  assert.doesNotMatch(markup, /<canvas|data-native-model|\.glb/);
  assert.match(story[1], /aria-pressed="false"/);
});

test('home prioritizes overdue work and removes that module from the remaining assignment list', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(22, 'Останній відкритий модуль'), continueModuleProgress: 70,
    assignments: [
      assignment(33, 'Наступне призначення', { isDueSoon: true }),
      assignment(11, 'Прострочене призначення', { isOverdue: true }),
      assignment(44, 'Вже завершене призначення', { isCompleted: true })
    ]
  }));
  assert.equal(primaryAction(markup).href, '/module/11#resume');
  assert.match(markup, /<h2 class="featureTitle">Прострочене призначення<\/h2>/);
  assert.equal(markup.split('Прострочене призначення').length - 1, 1);
  assert.match(markup, /Призначені вам/);
  assert.match(markup, /href="\/module\/33#resume"/);
  assert.doesNotMatch(markup, /Останній відкритий модуль|Вже завершене призначення/);
});

test('a due assignment can open its quiz even when another topic was visited more recently', async () => {
  const data = homeData({
    assignments: [assignment(11, 'Термінова тема', { isDueSoon: true, hasQuiz: true, progress: { progressPct: 100 } })],
    continueModule: learningModule(22, 'Остання тема'), continueModuleProgress: 30
  });
  assert.equal(primaryAction(await renderHome(data)).href, '/module/11/quiz');
  const review = await renderHome({ ...data, reviewModuleIds: [11] });
  assert.equal(primaryAction(review).href, '/module/11');
  assert.match(primaryAction(review).content, /Повторити матеріал/);
});

test('a fully viewed material with questions directs the next action to its quiz', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(22, 'Готовий до тесту матеріал', 3), continueModuleProgress: 100
  }));
  const action = primaryAction(markup);
  assert.equal(action.href, '/module/22/quiz');
  assert.match(action.content, /Перейти до тесту/);
  assert.match(markup, /Матеріал переглянуто\. Залишилося перевірити знання\./);
});

test('a fully viewed material without questions keeps its action on the material page', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(22, 'Матеріал без тесту', 0), continueModuleProgress: 100
  }));
  const action = primaryAction(markup);
  assert.equal(action.href, '/module/22');
  assert.match(action.content, /Продовжити навчання/);
  assert.doesNotMatch(markup, /href="\/module\/22\/quiz"|Перейти до тесту/);
});

test('the dashboard ring includes partial reading without reporting a passed module', async () => {
  const html = await renderHome(homeData({ totalModules: 73, progressPct: 0, viewedPct: 0.2, completedModules: 0, inProgressModules: 1 }));
  assert.match(html, /aria-label="Переглянуто матеріалів каталогу"[^>]+aria-valuenow="0.2"/);
  assert.match(html, /0,2<span>%<\/span>/);
  assert.match(html, /Завершено<\/dt><dd>0/);
});

test('an empty catalog renders honest zero progress and the no-result state without crashing', async () => {
  const markup = await renderHome(homeData({ totalModules: 0, completedModules: 0, inProgressModules: 0, progressPct: 0 }));
  assert.match(markup, /<h1>Головна<\/h1>/);
  assert.match(markup, /Матеріали незабаром з’являться/);
  assert.equal(primaryAction(markup).href, '/brands');
  assert.match(markup, /<p class="progressDescription">Залишилося модулів: 0<\/p>/);
  assert.match(markup, /aria-valuenow="0"/);
  assert.match(markup, /Нових матеріалів поки немає\./);
  assert.match(markup, /<p class="statValue">—<\/p><h2>Середній результат<\/h2>/);
  assert.match(markup, /Після першого тесту/);
  assert.doesNotMatch(markup, /NaN|Infinity|Ви завершили всі модулі|Рейтинг команди/);
});

test('a genuine zero quiz result remains visible rather than being treated as an absent result', async () => {
  const markup = await renderHome(homeData({ averageQuizScore: 0 }));
  assert.match(markup, /<p class="statValue">0%<\/p><h2>Середній результат<\/h2>/);
  assert.match(markup, /Найкращі спроби за модулями/);
  assert.doesNotMatch(markup, /Після першого тесту/);
});

test('home passes the whole team to its ranking and offers access beyond the first five participants', async () => {
  const leaderboard = Array.from({ length: 8 }, (_, index) => ({
    userId: index === 1 ? 'home-test-user' : `teammate-${index}`,
    name: `Колега ${index + 1}`, department: 'Навчання', completed: index < 2 ? 3 - index : 0, avgScore: null
  }));
  const markup = await renderHome(homeData({ leaderboard }));
  assert.match(markup, /Рейтинг команди/);
  assert.match(markup, /Учасників: 8/);
  assert.match(markup, /Показати всіх \(8\)/);
  assert.match(markup, /Показано 5 із 8/);
  assert.match(markup, /Колега 5/);
  assert.match(markup, /Колега 2[\s\S]*? · Ви/);
  assert.match(markup, /0<small>модулів/);
});

function recommendation(id, reason, overrides = {}) {
  return { id, title: 'Рекомендована тема ' + id, durationMin: 15,
    category: { name: 'Навушники', brand: { name: 'Apple', slug: 'apple' } },
    reason, progressPct: 0, quizReady: false, ...overrides };
}

test('a new learner gets a concrete next module without duplicating it in recommendations', async () => {
  const next = recommendation(41, 'next');
  const markup = await renderHome(homeData({ learningOverview: { brands: [], recommendations: [next, recommendation(42, 'next')] } }));
  assert.equal(primaryAction(markup).href, '/module/41');
  assert.equal(markup.split(next.title).length - 1, 1);
  assert.match(markup, /href="\/module\/42"/);
  assert.match(markup, /Далі у вашому маршруті/);
});

test('the featured product offers details and colors without adding controls inside recommendation links', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(1, 'Лінійка iPhone'), continueModuleProgress: 60,
    learningOverview: { brands: [], recommendations: [
      recommendation(2, 'next', { ...learningModule(2, 'Моделі iPhone') })
    ] }
  }));
  assert.match(markup, /aria-label="Колір iPhone 18 Pro"/);
  assert.match(markup, /aria-label="Роздивитися деталь — Камери"/);
  assert.match(markup, /aria-label="Льодовиковий"[^>]*aria-pressed="true"/);
  const card = markup.match(/<a [^>]*href="\/module\/2"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(card);
  assert.match(card[1], /iphone-duo-star-white/);
  assert.doesNotMatch(card[1], /<button/);
  assert.equal(primaryAction(markup).href, '/module/1#resume');
});

test('custom categories without a photo retain a working lesson and show no unrelated device controls', async () => {
  const topic = learningModule(3, 'Знайомство з командою');
  topic.category = { name: 'Вступ', brand: { name: 'Академія' } };
  const markup = await renderHome(homeData({ continueModule: topic, progressPct: 0 }));
  assert.equal(primaryAction(markup).href, '/module/3');
  assert.doesNotMatch(markup, /Роздивитися деталь|Колір iPhone|stroke-dashoffset=/);
});

test('recommendations distinguish a quiz-ready continuation from a material to review', async () => {
  const markup = await renderHome(homeData({
    continueModule: learningModule(22, 'Основний модуль'), continueModuleProgress: 70,
    learningOverview: { brands: [], recommendations: [recommendation(41, 'continue', { progressPct: 100, quizReady: true }), recommendation(42, 'review', { progressPct: 100, quizReady: true })] }
  }));
  assert.equal(primaryAction(markup).href, '/module/22#resume');
  assert.match(markup, /href="\/module\/41\/quiz"/);
  assert.match(markup, /href="\/module\/42"/);
  assert.doesNotMatch(markup, /href="\/module\/42\/quiz"/);
});

test('a complete catalog preserves the completion state instead of turning a suggestion into new work', async () => {
  const markup = await renderHome(homeData({ totalModules: 3, completedModules: 3, inProgressModules: 0, progressPct: 100,
    learningOverview: { brands: [], recommendations: [recommendation(41, 'review')] } }));
  assert.equal(primaryAction(markup).href, '/brands');
  assert.match(markup, /Ви завершили всі модулі/);
  assert.match(markup, /Закріпити знання/);
});

test('a fully read topic recommended for review opens its material rather than promising another quiz attempt', async () => {
  const markup = await renderHome(homeData({ continueModule: learningModule(22, 'Тема для повторення'), continueModuleProgress: 100,
    learningOverview: { brands: [], recommendations: [recommendation(22, 'review', { progressPct: 100, quizReady: true })] } }));
  assert.equal(primaryAction(markup).href, '/module/22');
  assert.match(primaryAction(markup).content, /Повторити матеріал/);
  assert.doesNotMatch(markup, /href="\/module\/22\/quiz"/);
});
