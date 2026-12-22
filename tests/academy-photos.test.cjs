const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
global.React = React;
require.extensions[".css"] = module => { module.exports = {}; };
const { ModuleArtwork } = require("../components/home/ModuleArtwork.tsx");
const { getDefaultPortalPageContent } = require("../lib/portal-pages.ts");

function photos(props) {
  const html = renderToStaticMarkup(React.createElement(ModuleArtwork, props));
  const images = Array.from(html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g), ([, src]) => {
    const url = new URL(src, "https://localhost");
    const file = url.searchParams.get("url") ?? url.pathname;
    assert.ok(file.startsWith("/materials/learning/academy/"), file);
    assert.ok(fs.statSync(path.join(__dirname, "../public", file)).size > 0, file);
    return file;
  });
  assert.ok(images.length, props.title);
  return images;
}

const sections = [
  ["services", "Сервіс та Продаж", ["Trade-In", "Техніки продажу", "Умови гарантії", "База знань сервісу"]],
  ["accessories", "Аксесуари", ["Чохли та MagSafe", "Захисне скло", "Зарядні пристрої та Power Bank", "Belkin", "Satechi", "Apple Peripherals"]],
  ["credits", "Кредити та Фінанси", ["ПриватБанк — розстрочка", "Monobank — «Покупка частинами»", "УКРСИББАНК", "Ідея Банк", "СЕНС Банк"]]
];

for (const [slug, category, lessons] of sections) {
  test(slug + " uses distinct local covers and the same artwork on each card and its lesson", () => {
    const page = getDefaultPortalPageContent(slug);
    const cover = photos({ title: page.title, cardId: slug, featured: true });
    assert.deepEqual(photos({ title: category, category }), cover);
    assert.equal(page.cards.length, lessons.length);
    const seen = new Set(cover);
    page.cards.forEach((card, index) => {
      const images = photos({ title: card.title, cardId: card.id });
      assert.deepEqual(photos({ title: lessons[index], category, featured: true }), images, card.id);
      for (const image of images) {
        assert.ok(!seen.has(image), card.id);
        seen.add(image);
      }
    });
  });
}
