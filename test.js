// Run with: node test.js
const assert = require("assert"),
  C = require("./js/core.js");
const mem = {};
global.localStorage = {
  getItem: (k) => mem[k] ?? null,
  setItem: (k, v) => (mem[k] = v),
};
const Store = require("./js/store.js"),
  T = "2026-12-25";
const daily = C.mk("daily", { date: T, repeat: "daily" }),
  weekly = C.mk("weekly", { date: T, repeat: "weekly" });
assert(
  C.on(daily, "2027-01-01") &&
    C.on(weekly, "2027-01-01") &&
    !C.on(weekly, "2026-12-26"),
);
C.toggle(daily, T);
assert.equal(C.nextD(daily, T), "2026-12-26");
const S = { items: [weekly], projects: [] },
  one = C.move(S, weekly.id, T, "2026-12-27", 600);
assert(
  !C.on(weekly, T) && one.start === 600 && !one.repeat && S.items.length === 2,
);
const p = C.parse(
  "title tomorrow @16:00 30m !2 #pro",
  [{ id: "me", name: "project" }],
  T,
);
assert.deepEqual(
  [p.title, p.date, p.start, p.pr, p.project],
  ["title", "2026-12-26", 960, 2, "me"],
);
assert.throws(() => C.clean({}));
let s = Store.load();
assert.equal(Store.warning(), "");
const n = s.items.length;
s.items.push(p);
s.projects.push({ id: "me", name: "project", color: "#f0b562" });
Store.commit();
assert.equal(Store.load().items.length, n + 1);
s = Store.load();
s.items = [];
Store.commit();
assert.equal(Store.undo().items.length, n + 1);
mem[Store.KEY] = "{broken";
assert.equal(Store.load().items.length, 0);
assert.equal(mem[Store.KEY + "-unreadable"], "{broken");
// Tags
const tags = [];
const tagged = C.parse("title @alpha @ALPHA @beta @09:30", [], T, "", tags);
assert.deepEqual(
  [tagged.title, tagged.start, tags.length, tagged.tags.length],
  ["title", 570, 2, 2],
);
assert.equal(C.parse("name@domain", [], T, "", tags).title, "name@domain");

// Subtasks on a repeating task are tracked per occurrence
const series = C.mk("series", { date: T, repeat: "daily", tags: [tags[0].id] });
series.subs.push(C.mkSub("step"));
C.toggleSub(series, series.subs[0], T);
assert.deepEqual(C.progress(series, T), [1, 1]);
assert.deepEqual(C.progress(series, "2026-12-26"), [0, 1]);
const moved = C.move({ items: [series] }, series.id, T, "2026-12-28", 60);
assert(moved.subs[0].done && moved.subs[0] !== series.subs[0]);
C.toggle(moved, moved.date);
assert.equal(moved.subs.length, 1);

// Views
const f = C.emptyFilter();
f.tags = [tags[0].id, tags[1].id];
assert.equal(C.match(tagged, f, T), T);
f.tagMode = "all";
f.due = "today";
assert.equal(C.match(tagged, f, "2026-12-26"), null);
f.tags = [];
assert.equal(C.match(C.mk("r", { date: T, repeat: "daily" }), f, T), T);
f.due = "overdue";
assert.equal(C.match(C.mk("old", { date: "2026-12-01" }), f, T), "2026-12-01");

// Older files and round trips
const old = C.clean({ projects: [], items: [{ title: "old" }] });
assert.deepEqual(
  [old.tags, old.views, old.items[0].tags, old.items[0].subs],
  [[], [], [], []],
);
const full = {
  projects: [],
  items: [series, moved],
  tags,
  views: [{ id: "v", name: "view", filter: { ...f, pr: [0, 2] } }],
};
assert.deepEqual(C.clean(JSON.parse(JSON.stringify(full))), full);

// Redo
s = Store.load();
s.items.push(C.mk("redo"));
Store.commit();
const count = s.items.length;
assert.equal(Store.undo().items.length, count - 1);
assert.equal(Store.redo().items.length, count);
assert.equal(Store.redo(), null);
console.log("All tests passed");
