const test = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
global.React = React;
const { LessonDetails, revealDetails } = require("../components/module/LessonDetails.tsx");

function disclosure(t, reduce = false) {
  const previous = global.window;
  global.window = { matchMedia: () => ({ matches: reduce }) };
  t.after(() => { if (previous === undefined) delete global.window; else global.window = previous; });

  const animations = [];
  const panel = {
    inert: false,
    animate() {
      const motion = {
        playbackRate: 1, currentTime: 100,
        reverse() { this.playbackRate *= -1; },
        cancel() { this.cancelled = true; }
      };
      animations.push(motion);
      return motion;
    },
    removeAttribute(key) { if (key === "inert") this.inert = false; }
  };
  const details = { open: false, dataset: {}, querySelector: () => panel };
  const summary = LessonDetails({ label: "Докладніше", children: "Текст" }).props.children[0];
  const click = () => summary.props.onClick({
    preventDefault() {}, currentTarget: { parentElement: details, nextElementSibling: panel }
  });
  return { details, panel, animations, click };
}

test("additional lesson content remains a native, initially collapsed disclosure", () => {
  const html = renderToStaticMarkup(React.createElement(LessonDetails, { label: "Джерела", id: "sources" }, "Опис"));
  assert.match(html, /^<details id="sources"[^>]*><summary[^>]*>.*Джерела.*<\/summary>/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  assert.match(html, /Опис/);
});

test("rapid toggles reverse the current animation and leave a fully readable panel", t => {
  const { click, animations, panel, details } = disclosure(t);
  click();
  click();
  assert.equal(animations[0].playbackRate, -1);
  assert.equal(details.open, true);
  assert.equal(panel.inert, true);
  click();
  assert.equal(animations.length, 1);
  assert.equal(animations[0].playbackRate, 1);
  animations[0].onfinish();
  assert.equal(details.open, true);
  assert.equal(panel.inert, false);
  assert.equal(details.dataset.motion, undefined);
  click();
  animations[1].onfinish();
  assert.equal(details.open, false);
});

test("a search link takes precedence over a pending collapse", t => {
  const { click, animations, panel, details } = disclosure(t);
  details.open = true;
  click();
  revealDetails(details);
  assert.equal(animations[0].cancelled, true);
  animations[0].onfinish();
  assert.equal(details.open, true);
  assert.equal(panel.inert, false);
  assert.equal(details.dataset.motion, undefined);
});

test("reduced motion opens and closes without animations", t => {
  const { click, animations, details } = disclosure(t, true);
  click();
  assert.equal(details.open, true);
  click();
  assert.equal(details.open, false);
  assert.equal(animations.length, 0);
});

test("the portal motion switch also disables lesson detail animations", t => {
  const previous = global.document;
  global.document = { documentElement: { dataset: { siteMotion: "off" } } };
  t.after(() => { if (previous === undefined) delete global.document; else global.document = previous; });
  const { click, animations, details } = disclosure(t);
  click();
  assert.equal(details.open, true);
  click();
  assert.equal(details.open, false);
  assert.equal(animations.length, 0);
});
