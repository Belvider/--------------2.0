const test = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
// tsx uses the project's preserved JSX; Next normally supplies the JSX runtime.
global.React = React;
const { renderToStaticMarkup } = require("react-dom/server");
const { AppRouterContext } = require("next/dist/shared/lib/app-router-context.shared-runtime");

// Node has no CSS loader; preserve class names while exercising the actual JSX.
require.extensions[".css"] = (module) => {
  module.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) };
};
const { ModuleViewer } = require("../components/module/ModuleViewer.tsx");

function render(blocks, withPhotoNotes = false) {
  return renderToStaticMarkup(React.createElement(
    AppRouterContext.Provider,
    { value: { refresh() {} } },
    React.createElement(ModuleViewer, { moduleId: 42, blocks, initialProgressPct: 0, hasQuiz: true, withPhotoNotes })
  ));
}

test("inline photos keep all original text anchors and appear at the selected heading only", () => {
  const block = {
    type: "text", title: "Кабелі Apple (живлення та дані)",
    html: '<p>Спершу звірте роз’єм.</p><h4 id="cable">USB-C Charge Cable</h4><ul><li>Довжина кабелю</li></ul>'
  };
  const original = render([block]);
  const illustrated = render([block], true);
  const anchors = html => html.match(/data-material-anchor="module-42-topic-1-text-\d+"/g);
  assert.equal(anchors(original).length, 3);
  assert.deepEqual(anchors(illustrated), anchors(original));
  assert.ok(!original.includes("data-lesson-photo"));
  assert.equal(illustrated.match(/data-lesson-photo=/g).length, 2);
  assert.match(illustrated, /Спершу звірте роз’єм[\s\S]+id="cable"[\s\S]+data-lesson-photo=[\s\S]+Довжина кабелю/);
  assert.equal(illustrated.match(/data-lesson-topic=/g).length, 1);
  assert.ok(illustrated.includes('aria-label="Роздивитися фото — USB‑C — MagSafe 3"'));
  for (const html of ['<h4>Інша тема</h4>', '<aside>' + block.html + '</aside>', block.html + '<img src="/mine.png" alt="Приклад">']) {
    assert.ok(!render([{ ...block, html }], true).includes("data-lesson-photo"));
  }
});

test("a photo boundary accounts for preceding links, nested markup and responsive tables", () => {
  const { prepareSearchableHtml } = require("../lib/content-anchors.ts");
  const html = '<table><tr><th>Модель</th></tr><tr><td>Air</td></tr></table><h3><b>Кабелі</b></h3><p>Перевірка</p>';
  const options = { showPermalinks: true, responsiveTables: true };
  const original = prepareSearchableHtml(html, "module-42-topic-1", options);
  const prepared = prepareSearchableHtml(html, "module-42-topic-1", { ...options, splitAfterHeading: "Кабелі" });
  assert.equal(prepared.html, original.html);
  assert.deepEqual(prepared.fragments, original.fragments);
  assert.ok(prepared.html.slice(0, prepared.splitAt).endsWith("</h3>"));
  assert.ok(prepared.html.slice(prepared.splitAt).startsWith("<p "));
});

test("each topic in the compact contents links to its rendered learning section", () => {
  const blocks = [
    { type: "text", title: "Вибір моделі", html: "<p>Спочатку з’ясуйте потреби клієнта.</p>" },
    { type: "text", title: "Нова техніка", html: "<p>Порівняйте характеристики.</p>" },
    { type: "facts", title: "Що перевірити", items: ["Стан корпусу", "Комплектацію"] }
  ];
  const html = render(blocks);
  for (let index = 1; index <= blocks.length; index += 1) {
    assert.ok(html.includes(`href="#module-42-topic-${index}"`));
    assert.ok(html.includes(`id="module-42-topic-${index}" tabindex="-1"`));
  }
  for (const block of blocks) assert.ok(html.includes(block.title));
  assert.equal(/>Текст<|>ТЕКСТ</.test(html), false);
  assert.ok(html.includes('aria-current="step"'));
  assert.ok(html.includes('href="#top"'));
  assert.ok(html.includes('aria-label="Переглянутий матеріал"'));
  assert.ok(html.indexOf("<aside") < html.indexOf('id="module-42-content"'), "module navigation comes before learning content in keyboard and reading order");
});

test("long lessons show every topic and a single model search without page controls", () => {
  const html = render([
    { type: "text", title: "Вступ", html: "<p>Початок</p>" },
    ...["Air", "Pro"].map(title => ({ type: "productCatalog", title, products: [
      { title, slug: title.toLowerCase(), overview: ["A", "B", "C", "D"], highlights: [], colors: [] }
    ] })),
    { type: "facts", title: "Підсумок", items: ["Результат"] }
  ]);
  assert.equal(html.match(/data-lesson-topic=/g).length, 4);
  assert.equal(html.match(/type="search"/g).length, 1);
  assert.match(html, /id="module-42-topic-3-product-1-spec-4"/);
  assert.match(html, /Результат/);
  assert.doesNotMatch(html, /Перехід між розділами|>Далі<|>Назад</);
});

test("catalog preserves learning summary and available color controls without an empty image placeholder", () => {
  const html = render([{ type: "productCatalog", title: "Модельний ряд", products: [
    { slug: "example", title: "Модель (2026)", family: "Основна", summary: "Для щоденних завдань.", overview: ["Екран: 6 дюймів"], highlights: ["Поясніть відмінності екранів."], colors: [] },
    { slug: "example-pro", title: "Модель Pro (2026)", family: "Pro", overview: [], highlights: [], colors: [{ label: "Синій", caption: "Синій", imageUrl: "/images/example.jpg", default: true }] }
  ] }]);
  assert.ok(html.includes("Для щоденних завдань."));
  assert.ok(html.includes("Поясніть відмінності екранів."));
  assert.ok(html.includes('aria-label="Знайти модель"'));
  assert.doesNotMatch(html, /aria-pressed="true"/, "a single photo needs no variant switcher");
  assert.ok(html.includes('href="#example-pro"'));
  assert.equal(html.includes("Зображення не додано"), false);
  assert.equal(html.includes("Внутрішній конспект"), false);
});

test("variant controls keep their selection and original deep links in a continuous catalog", () => {
  const html = render([{ type: "productCatalog", title: "Моделі", products: [
    { slug: "example", title: "Модель", overview: [], highlights: [], colors: [
      { label: "Білий", imageUrl: "/images/white.jpg" },
      { label: "Чорний", imageUrl: "/images/black.jpg", default: true }
    ] }
  ] }]);
  assert.match(html, /id="module-42-topic-1-product-1-color-1"[^>]+aria-pressed="false"/);
  assert.match(html, /id="module-42-topic-1-product-1-color-2"[^>]+aria-pressed="true"/);
});

test("empty material does not display a misleading page counter", () => {
  const html = render([]);
  assert.ok(html.includes("Навчальні матеріали ще не опубліковані."));
  assert.equal(html.includes("1 / 0"), false);
  assert.equal(html.includes('aria-label="Перехід між розділами"'), false);
});

test("lesson photos and catalog variants have accessible previews that keep their natural proportions", () => {
  const photo = render([{ type: "image", title: "Комплект", url: "/kit.png", caption: "Насадки" }]);
  assert.match(photo, /aria-label="Роздивитися фото — Комплект"/);
  assert.match(photo, /<figcaption>Насадки<\/figcaption>/);
  assert.doesNotMatch(photo, /object-cover/);
  const item = render([{ type: "productCatalog", title: "Моделі", products: [
    { slug: "phone", title: "Телефон", overview: [], highlights: [],
      colors: [{ label: "Бордовий", caption: "Бордовий", imageUrl: "/materials/iphone/2026/18-pro/burgundy.png" }] }
  ] }]);
  assert.match(item, /aria-label="Роздивитися фото — Телефон, Бордовий"/);
  assert.match(item, /class="framedProductImage"[^>]*height:auto/);
});

test("a repeated specification is displayed once and both original anchors still resolve", () => {
  const html = render([{ type: "productCatalog", title: "Планшети", products: [
    { slug: "tablet", title: "Планшет", overview: ["Дисплей Retina"],
      highlights: ["Дисплей Retina", "Сканер відбитка"], colors: [] }
  ] }]);
  const text = html.replace(/<[^>]+>/g, "");
  assert.equal(text.split("Дисплей Retina").length, 2);
  for (const target of ["spec-1", "highlight-1", "highlight-2"]) {
    assert.ok(html.includes(`id="module-42-topic-1-product-1-${target}"`));
  }
});

test("catalogs show every model, specification and explanation without expanding details", () => {
  const catalogs = [
    require("../lib/content/dyson-hair-stylers.ts").dysonHairStylersCatalogBlocks,
    require("../lib/content/dyson-vacuums.ts").dysonVacuumsCatalogBlocks,
    require("../lib/content/dyson-air-purifiers.ts").dysonAirPurifiersCatalogBlocks,
    require("../lib/content/garmin-smart-watches.ts").garminSmartWatchesCatalogBlocks,
    require("../lib/content/marshall-bluetooth-speakers.ts").marshallSpeakersCatalogBlocks,
    require("../lib/content/jbl-bluetooth-speakers.ts").jblCatalogBlocks,
    require("../lib/content/harman-home-audio.ts").harmanHomeAudioCatalogBlocks
  ];
  for (const blocks of catalogs) {
    const html = render(blocks).replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, "");
    const cards = new Map(Array.from(html.matchAll(/<article\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g),
      ([, id, body]) => [id, body]));
    assert.ok(cards.size > 0);
    blocks.forEach((block, topic) => block.products?.forEach((product, index) => {
      const anchor = `module-42-topic-${topic + 1}-product-${index + 1}`;
      const card = cards.get(anchor);
      assert.ok(card, product.title);
      for (const line of [product.title, product.family, product.summary, ...product.highlights]) {
        if (line && !product.overview.includes(line)) {
          assert.ok(card.includes(renderToStaticMarkup(line)), `${product.title} — ${line}`);
        }
      }
      for (const [type, lines] of [["spec", product.overview], ["highlight", product.highlights]]) {
        lines.forEach((line, n) => assert.ok(card.includes(`id="${anchor}-${type}-${n + 1}"`), line));
      }
    }));
  }
});

test("imported photo captions stay visible alongside prompts and custom captions stay intact", () => {
  const block = { type: "image", title: "Dyson Airwrap", url: "/materials/dyson-hair-stylers/airwrap-main.png" };
  const imported = "Базовий візуальний орієнтир по Dyson hair-категорії";
  const custom = "Покажіть, як змінити насадку.";
  const html = render([{ ...block, caption: imported }, { ...block, caption: custom }]);
  assert.ok(html.includes(imported));
  assert.match(html, /Знайдіть на фото насадки/);
  assert.ok(html.includes(custom));
});
