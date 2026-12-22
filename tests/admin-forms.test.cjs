const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const React = require("react");

global.React = React;

// Exercise the actual submit handlers without a browser or database. React clears
// SyntheticEvent.currentTarget once the synchronous part of the handler ends.
function componentHarness(path, exportName) {
  const states = [];
  let stateIndex = 0;
  let effects = [];
  let refreshes = 0;
  const hooks = {
    ...React,
    useState(initial) {
      const index = stateIndex++;
      if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
      return [states[index], (next) => { states[index] = typeof next === "function" ? next(states[index]) : next; }];
    },
    useMemo: (compute) => compute(),
    useEffect: (effect) => { effects.push(effect); }
  };
  const originalLoad = Module._load;
  const resolved = require.resolve(path);
  delete require.cache[resolved];
  Module._load = function (request, parent, isMain) {
    if (request === "react") return hooks;
    if (request === "next/navigation") return { useRouter: () => ({ refresh: () => { refreshes++; } }) };
    return originalLoad.call(this, request, parent, isMain);
  };
  let Component;
  try { Component = require(resolved)[exportName]; }
  finally { Module._load = originalLoad; delete require.cache[resolved]; }
  return {
    render(props) { stateIndex = 0; effects = []; return Component(props); },
    flushEffects() { for (const effect of effects) effect(); },
    get states() { return states; },
    get refreshes() { return refreshes; }
  };
}

function findElements(node, predicate, result = []) {
  if (Array.isArray(node)) {
    for (const child of node) findElements(child, predicate, result);
  } else if (node && typeof node === "object" && node.props) {
    if (predicate(node)) result.push(node);
    findElements(node.props.children, predicate, result);
  }
  return result;
}

const brands = [{ id: 1, name: "Brand", slug: "brand", logoUrl: "", description: "Brand description", categoryCount: 1, moduleCount: 0,
  categories: [{ id: 2, name: "Category", slug: "category", description: "Category description", modules: [] }] }];

function fakeForm() {
  const fields = { name: "New item", slug: "new-item", logoUrl: "/logos/example.svg", description: "A meaningful description", brandId: "1", categoryId: "2", title: "New module", durationMin: "10" };
  return { fields, resets: 0, reset() { this.resets++; } };
}

async function withFormData(callback) {
  const original = global.FormData;
  global.FormData = class {
    constructor(form) { this.fields = { ...form.fields }; }
    get(name) { return this.fields[name] ?? null; }
  };
  try { await callback(); }
  finally { global.FormData = original; }
}

test("brand, category and module forms reset the captured form after React clears currentTarget", async () => {
  const originalFetch = global.fetch;
  try {
    await withFormData(async () => {
      for (const [index, entity] of ["brand", "category", "module"].entries()) {
        const notices = [];
        const harness = componentHarness("../components/admin/tabs/AdminContentTab.tsx", "AdminContentTab");
        const tree = harness.render({ role: "ADMIN", initialBrands: brands, portalPages: [], onNotice: (notice) => notices.push(notice) });
        const form = fakeForm();
        let resolveFetch;
        global.fetch = (_url, options) => {
          assert.equal(JSON.parse(options.body).entity, entity);
          return new Promise((resolve) => { resolveFetch = resolve; });
        };
        const submit = findElements(tree, (element) => element.type === "form")[index].props.onSubmit;
        const event = { preventDefault() {}, currentTarget: form };
        const pending = submit(event);
        event.currentTarget = null;
        resolveFetch(Response.json({ [entity]: { id: 7, name: "New item", title: "New module" } }));
        await pending;
        assert.equal(form.resets, 1, `${entity}: reset succeeds after the awaited response`);
        assert.equal(harness.refreshes, 1, `${entity}: the new item is refreshed exactly once`);
        assert.equal(notices.length, 1, `${entity}: no post-success exception is reported`);
        assert.match(notices[0], /додано|створено/);
        assert.equal(harness.states.at(-1), false, `${entity}: the submit button recovers`);
      }
    });
  } finally { global.fetch = originalFetch; }
});

test("admin create forms preserve the draft and unlock submission after network or invalid JSON failures", async () => {
  const originalFetch = global.fetch;
  try {
    await withFormData(async () => {
      for (const fail of [async () => { throw new TypeError("Failed to fetch"); }, async () => new Response("Not JSON", { status: 502 })]) {
        for (const index of [0, 1, 2]) {
          const notices = [];
          const harness = componentHarness("../components/admin/tabs/AdminContentTab.tsx", "AdminContentTab");
          const props = { role: "ADMIN", initialBrands: brands, portalPages: [], onNotice: (notice) => notices.push(notice) };
          const form = fakeForm();
          global.fetch = fail;
          const submit = findElements(harness.render(props), (element) => element.type === "form")[index].props.onSubmit;
          await submit({ preventDefault() {}, currentTarget: form });
          assert.equal(form.resets, 0, "failed requests must preserve entered data");
          assert.equal(form.fields.name, "New item");
          assert.equal(harness.refreshes, 0);
          assert.equal(harness.states.at(-1), false);
          assert.equal(notices.length, 1);
          assert.match(notices[0], /сервер|відповідь/);
          const buttons = findElements(harness.render(props), (element) => element.type === "button" && element.props.type === "submit");
          assert.equal(buttons[index].props.disabled, false, "the user can retry without reloading");
        }
      }
    });
  } finally { global.fetch = originalFetch; }
});

test("employee filters combine with search and never keep hidden bulk selections", () => {
  const harness = componentHarness("../components/admin/tabs/AdminUsersTab.tsx", "AdminUsersTab");
  const users = ["Марія", "Назар", "Олена"].map((name, index) => ({
    id: String(index), name, role: index < 2 ? "SELLER" : "MANAGER", department: "Продажі", store: "Київ",
    isActive: index !== 1, createdAt: "2026-10-01", _count: { progresses: 0 }
  }));
  const props = { currentUserId: "admin", role: "ADMIN", initialUsers: users, initialInactive: true, onNotice() {} };
  const render = () => harness.render(props);
  const field = label => findElements(render(), element => element.props["aria-label"] === label)[0];
  const count = () => findElements(render(), element => element.type === "tr" && element.key != null).length;
  assert.equal(count(), 1);
  field("Вибрати Назар").props.onChange({ target: { checked: true } });
  assert.ok(field("Дія для вибраних працівників"));
  field("Статус акаунта").props.onChange({ target: { value: "active" } });
  assert.equal(field("Дія для вибраних працівників"), undefined);
  assert.equal(count(), 2);
  field("Фільтр за роллю").props.onChange({ target: { value: "MANAGER" } });
  assert.equal(count(), 1);
  assert.ok(field("Вибрати Олена"));
  findElements(render(), element => element.props.type === "search")[0].props.onChange({ target: { value: "Марія" } });
  assert.equal(count(), 0);
});

test("refreshed employee props replace stale rows and remove deleted selections", () => {
  const harness = componentHarness("../components/admin/tabs/AdminUsersTab.tsx", "AdminUsersTab");
  const user = (id, name) => ({ id, name, email: `${id}@example.test`, role: "SELLER", department: "Sales", position: "Seller", store: null, isActive: true, createdAt: "2026-10-01", _count: { progresses: 0, attempts: 0 } });
  const props = { currentUserId: "admin", role: "ADMIN", initialUsers: [user("one", "One"), user("two", "Two")], onNotice() {} };
  const first = harness.render(props);
  harness.flushEffects();
  const selectAll = findElements(first, (element) => element.type === "input" && element.props.type === "checkbox")[0];
  selectAll.props.onChange({ target: { checked: true } });
  assert.deepEqual(harness.states[2], ["one", "two"]);

  const refreshed = [user("one", "Updated one"), user("three", "New employee")];
  harness.render({ ...props, initialUsers: refreshed });
  harness.flushEffects();
  assert.deepEqual(harness.states[0], refreshed);
  assert.deepEqual(harness.states[2], ["one"], "deleted users cannot remain selected for later bulk actions");
  const tree = harness.render({ ...props, initialUsers: refreshed });
  const labels = findElements(tree, (element) => typeof element.props.children === "string").map((element) => element.props.children);
  assert.ok(labels.includes("Updated one"));
  assert.ok(labels.includes("New employee"));
  assert.equal(labels.includes("Two"), false);
});


test("team progress uses the dashboard denominator, reading mode and Kyiv calendar boundaries", () => {
  const { summarizeTeamLearning } = require("../lib/admin-team.ts");
  const summarize = (rows, total = 4) => summarizeTeamLearning(rows, total, "2026-12-22");
  const row = (id, pct, status, iso) => ({ moduleId: id, progressPct: pct, status, lastSeenAt: new Date(iso) });
  const old = row(1, 20, "COMPLETED", "2026-12-15T21:59:00Z");
  const last = row(2, 25, "IN_PROGRESS", "2026-12-15T22:00:00Z");
  assert.deepEqual(summarize([last, old]), {
    total: 4, completed: 1, viewedPct: 31.3, activity: "recent", stage: "learning", lastViewed: "16.12.2026"
  });
  assert.equal(summarize([old]).activity, "away");
  assert.deepEqual(summarize([row(1, 0, "NOT_STARTED", "2026-12-22T12:00:00Z")]), summarize([]));
  assert.equal(summarize([], 0).stage, "new");
  assert.equal(summarize([], 0).viewedPct, 0);
  assert.equal(summarize([row(1, 1, "IN_PROGRESS", "2026-12-21T22:01:00Z")], 73).viewedPct, 0.1);
  const read = summarize([row(1, 100, "IN_PROGRESS", "2026-12-21T22:01:00Z")], 1);
  assert.equal(read.lastViewed, "сьогодні");
  assert.equal(read.stage, require("../lib/lesson-mode.ts").quizzesEnabled ? "learning" : "complete");
});

test("team activity, progress, account and Telegram search intersect and clear bulk selections", () => {
  const harness = componentHarness("../components/admin/tabs/AdminUsersTab.tsx", "AdminUsersTab");
  const users = ["Анна", "Богдан", "Віра"].map((name, i) => ({
    id: "person-" + i, name, role: "SELLER", email: "user" + i + "@example.test", department: "Продажі",
    store: "Київ", position: "Продавець", isActive: i !== 0, createdAt: "2026-10-01", _count: { progresses: 1 },
    telegramUsername: i === 0 ? "Example_user" : null, learning: {
      stage: i === 1 ? "complete" : "learning", activity: i === 2 ? "recent" : "away", total: 10, completed: i === 1 ? 10 : 3,
      viewedPct: i === 1 ? 100 : 30, lastViewed: "10.12.2026"
    }
  }));
  const props = { currentUserId: "admin", role: "ADMIN", initialUsers: users, onNotice() {} };
  const elements = test => findElements(harness.render(props), test);
  const field = name => elements(e => e.props["aria-label"] === name)[0];
  const rows = () => elements(e => e.props.className === "team-card").map(e => e.key);
  const change = (name, value) => field(name).props.onChange({ target: { value } });
  field("Вибрати Віра").props.onChange({ target: { checked: true } });
  elements(e => e.props["data-activity"] === "away")[0].props.onClick();
  assert.deepEqual(rows(), ["person-0", "person-1"]);
  assert.equal(field("Дія для вибраних працівників"), undefined);
  change("Прогрес навчання", "learning");
  assert.deepEqual(rows(), ["person-0"]);
  change("Статус акаунта", "active");
  assert.deepEqual(rows(), []);
  change("Статус акаунта", "inactive");
  elements(e => e.props.type === "search")[0].props.onChange({ target: { value: "@EXAMPLE_user" } });
  assert.deepEqual(rows(), ["person-0"]);
  const chat = elements(e => e.type === "a" && e.props.href === "https://t.me/Example_user");
  assert.equal(chat.length, 1);
  assert.equal(chat[0].props.rel, "noopener noreferrer");
  elements(e => e.props.children === "Скинути фільтри")[0].props.onClick();
  assert.equal(rows().length, 3);
  const managerView = harness.render({ ...props, role: "MANAGER" });
  assert.equal(findElements(managerView, e => e.props.className === "team-chat").length, 1);
  assert.equal(findElements(managerView, e => e.props["aria-label"]?.startsWith("Керування доступом")).length, 0);
  assert.equal(findElements(managerView, e => e.props.type === "checkbox").length, 0);
});
