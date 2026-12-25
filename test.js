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
const daily = C.mk("d", { date: T, repeat: "daily" }),
  weekly = C.mk("w", { date: T, repeat: "weekly" });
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
  "Call Ana tomorrow @16:00 30m !2 #per",
  [{ id: "me", name: "Personal" }],
  T,
);
assert.deepEqual(
  [p.title, p.date, p.start, p.pr, p.project],
  ["Call Ana", "2026-12-26", 960, 2, "me"],
);
assert.throws(() => C.clean({}));
let s = Store.load();
const n = s.items.length;
s.items.push(p);
s.projects.push({ id: "me", name: "Personal", color: "#f0b562" });
Store.commit();
assert.equal(Store.load().items.length, n + 1);
s = Store.load();
s.items = [];
Store.commit();
assert.equal(Store.undo().items.length, n + 1);
mem[Store.KEY] = "{broken";
assert.equal(Store.load().items.length, 0);
assert.equal(mem[Store.KEY + "-unreadable"], "{broken");
console.log("All tests passed");
