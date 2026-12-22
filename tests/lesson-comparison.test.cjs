const test = require("node:test");
const assert = require("node:assert/strict");
const { lessonModels, initialPair, compareModels, selectFirstModel } = require("../lib/lesson-comparison.ts");
const { chapterIllustrations } = require("../lib/lesson-illustrations.ts");

test("chapter illustrations only pick the stated models, using the catalog's original photos and anchors", () => {
  const air = { title: "iPhone Air (2025)", anchor: "air", image: "/air.png" };
  const pro = { title: "iPhone 18 Pro / iPhone 18 Pro Max (2026)", anchor: "pro", image: "/pro.png" };
  const other = { ...air, title: "iPhone Air Plus" };
  assert.deepEqual(chapterIllustrations("Лінійки iPhone", [other, pro, air]), [air, pro]);
  assert.deepEqual(chapterIllustrations("Лінійки iPhone", [other]), []);
  assert.deepEqual(chapterIllustrations("Інша тема", [air, pro]), []);
  assert.equal(chapterIllustrations("Прийом iPad — повний чек-лист")[0].title, "iPad");
});

test("a model picked from the lesson becomes the first comparison without a duplicate", () => {
  const pair = [4, 7];
  assert.deepEqual(selectFirstModel(pair, 2), [2, 7]);
  assert.deepEqual(selectFirstModel(pair, 7), [7, 4]);
  assert.deepEqual(selectFirstModel(pair, 4), [4, 7]);
  assert.deepEqual(pair, [4, 7]);
});

function model(title, overview = []) {
  return {
    slug: title, title, overview, highlights: ["Додаткова інформація"],
    colors: [{ imageUrl: "/first.png" }, { imageUrl: "/main.png", default: true }]
  };
}

test("comparisons preserve the catalog order, original data and precise product links", () => {
  const blocks = [
    { type: "text", title: "Огляд", html: "<p>Вступ</p>" },
    { type: "productCatalog", products: [
      { ...model("Текст без фото"), colors: [] }, model("iPhone 18 Pro"), model("iPhone Duo")
    ] },
    { type: "productCatalog", products: [model("Інша модель")] }
  ];
  const original = structuredClone(blocks);
  const options = lessonModels(7, blocks);
  assert.equal(options[0].image, "/main.png");
  assert.deepEqual(options.map(m => m.anchor), [
    "module-7-topic-2-product-2", "module-7-topic-2-product-3", "module-7-topic-3-product-1"
  ]);
  assert.deepEqual(initialPair(options), [0, 1]);
  assert.deepEqual(blocks, original);
});

test("comparison pairs values by label, preserves punctuation and never infers missing values", () => {
  const a = model("A", ["Пам’ять: 256 ГБ", "Дисплей: 16:9", "Колір: білий"]);
  const b = model("B", ["Дисплей: 4:3", "ПАМ'ЯТЬ: 512 ГБ", "Вага: 160 г"]);
  assert.deepEqual(compareModels(a, b), [
    { label: "Пам’ять", left: "256 ГБ", right: "512 ГБ" },
    { label: "Дисплей", left: "16:9", right: "4:3" },
    { label: "Колір", left: "білий", right: undefined },
    { label: "Вага", left: undefined, right: "160 г" }
  ]);
});

test("free text and duplicate labels survive without creating a false match to a named spec", () => {
  const a = model("A", ["Камера: 12 Мп", "Камера: 24 Мп", "Дисплей Retina", "Процесор А10"]);
  const b = model("B", ["Камера: 48 Мп", "Пам'ять: 256 ГБ"]);
  const rows = compareModels(a, b);
  assert.equal(rows[0].left, "12 Мп · 24 Мп");
  assert.equal(rows[1].left, "Дисплей Retina · Процесор А10");
  assert.equal(rows[1].right, undefined);
  assert.equal(rows[2].left, undefined);
});
