const test = require("node:test");
const assert = require("node:assert/strict");
const { mergeTopics, readState, readingKey, resumePlace, seenAtProgress, placeSnapshot, topicSnapshot } =
  require("../lib/reading-state.ts");
const version = "2026-12-21T10:00:00.000Z";
const state = { version, count: 5, place: { topic: 3, product: 4 }, seen: [0, 3] };

test("reading positions use a separate key per lesson and learner", () => {
  assert.notEqual(readingKey("a:2", 1), readingKey("a", 21));
  assert.notEqual(readingKey("a", 1), readingKey("b", 1));
  assert.notEqual(readingKey("a", 1), readingKey("a", 2));
});

test("a fresh browser restores the exact product and nonsequential topics", () => {
  const saved = readState(state, version, 5);
  assert.deepEqual(seenAtProgress(saved, 40), [0, 3]);
  assert.deepEqual(resumePlace(saved, 40), { topic: 3, product: 4, count: 5 });
  assert.deepEqual(resumePlace({ ...saved, seen: [0, 2, 3] }, 60), { topic: 2, product: null, count: 5 });
  assert.equal(resumePlace(saved, 100), null);
});

test("a modified lesson or inconsistent snapshot cannot apply stale topics", () => {
  assert.equal(readState(state, new Date(0).toISOString(), 5), null);
  assert.equal(readState(state, version, 4), null);
  assert.equal(seenAtProgress(state, 20), null);
  assert.equal(readState({ ...state, seen: [5] }, version), null);
  assert.equal(readState({ ...state, seen: [1, 1] }, version), null);
  assert.equal(placeSnapshot.safeParse({ version, count: 3, topic: 4, product: null }).success, false);
  assert.equal(topicSnapshot.safeParse({ version, count: 3, seen: [0, 0, 1] }).success, false);
  assert.equal(topicSnapshot.safeParse({ version, count: 3, seen: [-1] }).success, false);
});

test("parallel reading merges distinct topics without double credit on retries", () => {
  const extra = { version, count: 5, seen: [0, 4] };
  const merged = mergeTopics(state, extra, 40);
  assert.deepEqual(merged.seen, [0, 3, 4]);
  assert.deepEqual(merged.place, state.place);
  assert.deepEqual(mergeTopics(merged, extra, 60), merged);
  assert.deepEqual(mergeTopics(merged, extra, 0).seen, [0, 4]);
});

test("the model name survives topic updates and disappears when its topic is complete", () => {
  const place = { ...state.place, productName: "iPhone 11 (2019)" };
  const saved = readState({ ...state, place }, version);
  const next = mergeTopics(saved, { version, count: 5, seen: [1, 3] }, 40);
  assert.equal(resumePlace(next, 60).productName, place.productName);
  const finished = mergeTopics(next, { version, count: 5, seen: [2] }, 60);
  assert.deepEqual(resumePlace(finished, 80), { topic: 5, product: null, count: 5 });
});
