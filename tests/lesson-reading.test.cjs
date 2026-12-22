const test = require("node:test");
const assert = require("node:assert/strict");
const { getReadingPosition, restoreTopics, nextReadingLesson } = require("../lib/lesson-reading.ts");

test("the next lesson stays in the category, then wraps through the remaining brand catalog", () => {
  const catalog = [1, 1, 2, 3].map((categoryId, index) => ({ id: index + 1, categoryId }));
  assert.equal(nextReadingLesson(catalog, 1).id, 2);
  assert.equal(nextReadingLesson(catalog, 2).id, 1);
  assert.equal(nextReadingLesson(catalog.slice(1), 2).id, 3);
  assert.equal(nextReadingLesson(catalog, 4).id, 1);
  assert.equal(nextReadingLesson([catalog[0]], 1), null);
  assert.equal(nextReadingLesson(catalog, 10), null);
});

test("loading a long lesson does not complete topics below the fold", () => {
  const sections = [{ top: 420, bottom: 1090 }, { top: 1100, bottom: 1670 }];
  assert.deepEqual(getReadingPosition(sections, 900), { active: 0, finished: [] });
  assert.deepEqual(getReadingPosition([{ top: 300, bottom: 500 }], 800), { active: 0, finished: [0] });
});

test("a deep link skips earlier topics and respects the mobile navigation bar", () => {
  const sections = [{ top: -500, bottom: -60 }, { top: -20, bottom: 410 }, { top: 450, bottom: 790 }];
  assert.deepEqual(getReadingPosition(sections, 800, 80), { active: 1, finished: [1] });
  assert.deepEqual(getReadingPosition(sections, 800), { active: 1, finished: [1, 2] });
});

test("out-of-order reading is restored only if it matches saved progress", () => {
  assert.deepEqual([...restoreTopics(12, 17, "[2,7]")], [2, 7]);
  for (const invalid of ["[7,7]", "[1,12]", "[4]", "null", "broken"]) {
    assert.deepEqual([...restoreTopics(12, 17, invalid)], [0, 1]);
  }
  assert.deepEqual([...restoreTopics(3, 100)], [0, 1, 2]);
});

const { prepareSearchableHtml } = require("../lib/content-anchors.ts");
test("stacked table labels preserve the original row links and escape header text", () => {
  const html = '<table><thead><tr><th>Серія</th><th>&lt;img onerror=x&gt;</th></tr></thead>' +
    '<tbody><tr><td>Air</td><td>Вага</td></tr><tr><td>Pro</td><td>Камера</td></tr></tbody></table>';
  const original = prepareSearchableHtml(html, "lesson");
  const stacked = prepareSearchableHtml(html, "lesson", { responsiveTables: true });
  assert.deepEqual(stacked.fragments, original.fragments);
  assert.match(stacked.html, /<table data-reader-table>/);
  assert.equal(stacked.html.match(/<span data-column-label aria-hidden="true">&lt;img onerror=x&gt;<\/span>/g).length, 2);
  assert.match(stacked.html, /<tr id="lesson-text-3"/);
  assert.doesNotMatch(stacked.html, /<img/);
  assert.doesNotMatch(original.html, /data-column-label/);
});

test("merged cells retain horizontal scrolling instead of receiving incorrect labels", () => {
  const html = '<table><thead><tr><th>Серія</th><th>Ціна</th></tr></thead>' +
    '<tbody><tr><td colspan="2">Усі моделі</td></tr></tbody></table>';
  const result = prepareSearchableHtml(html, "lesson", { responsiveTables: true });
  assert.doesNotMatch(result.html, /data-column-label|data-reader-table/);
  assert.match(result.html, /table-scroll/);
});
