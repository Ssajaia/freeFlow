// Pure data logic: no DOM, no storage.
const Core = (() => {
  const uid = () => Math.random().toString(36).slice(2, 9);
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;

  const day = (n, base) => {
    const d = base ? new Date(base + "T12:00") : new Date();
    d.setDate(d.getDate() + n);
    return iso(d);
  };

  const mk = (title, o = {}) => ({
    id: uid(),
    type: "task",
    title,
    desc: "",
    date: "",
    start: null,
    dur: 30,
    pr: 0,
    project: "",
    done: false,
    repeat: "",
    doneDates: [],
    skip: [],
    tags: [],
    subs: [],
    ...o,
  });

  const weekday = (d) => new Date(d + "T12:00").getDay();

  const on = (i, d) =>
    !i.repeat
      ? i.date === d
      : d >= i.date &&
        !i.skip.includes(d) &&
        (i.repeat === "daily" || weekday(d) === weekday(i.date));

  const isDone = (i, d) => (i.repeat ? i.doneDates.includes(d) : i.done);

  const nextD = (i, T) => {
    if (!i.repeat) return i.date;
    let d = i.date > T ? i.date : T;

    for (let n = 0; n < 800; n++, d = day(1, d))
      if (on(i, d) && !i.doneDates.includes(d)) break;

    return d;
  };

  function toggle(i, d) {
    if (i.repeat)
      i.doneDates = isDone(i, d)
        ? i.doneDates.filter((x) => x !== d)
        : [...i.doneDates, d];
    else i.done = !i.done;

    return isDone(i, d);
  }

  const COLORS = ["#9d8cff", "#58d6c0", "#f0b562", "#ff7385", "#69b7ff"];

  const mkSub = (title) => ({ id: uid(), title, done: false, doneDates: [] });

  const subDone = (i, s, d) => (i.repeat ? s.doneDates.includes(d) : s.done);

  const toggleSub = (i, s, d) => {
    if (i.repeat)
      s.doneDates = s.doneDates.includes(d)
        ? s.doneDates.filter((x) => x !== d)
        : [...s.doneDates, d];
    else s.done = !s.done;
  };

  const progress = (i, d) => [
    i.subs.filter((s) => subDone(i, s, d)).length,
    i.subs.length,
  ];

  // Tags are single words, unique regardless of case.
  const tagName = (v) =>
    String(v)
      .trim()
      .replace(/^[@#]+/, "")
      .replace(/\s+/g, "-");

  const findTag = (tags, name) =>
    tags.find((t) => t.name.toLowerCase() === tagName(name).toLowerCase());

  function addTag(tags, name) {
    const n = tagName(name);
    if (!n) return null;

    let t = findTag(tags, n);
    if (!t)
      tags.push(
        (t = {
          id: uid(),
          name: n,
          color: COLORS[tags.length % COLORS.length],
        }),
      );

    return t.id;
  }

  const emptyFilter = () => ({
    status: "open",
    due: "any",
    from: "",
    to: "",
    pr: [],
    projects: [],
    tags: [],
    tagMode: "any",
  });

  const hasTags = (i, ids, mode) =>
    !ids.length ||
    ids[mode === "all" ? "every" : "some"]((t) => i.tags.includes(t));

  // Returns the date to show the task on, or null if it does not match.
  function match(i, f, T) {
    if (i.type !== "task") return null;

    const d = !i.repeat
      ? i.date
      : f.due === "today" || f.status === "done"
        ? T
        : nextD(i, T);

    if (i.repeat && !on(i, d)) return null;

    const done = isDone(i, d);
    const due = {
      any: () => true,
      none: () => !d,
      today: () => d === T,
      overdue: () => !i.repeat && !!d && d < T && !done,
      week: () => !!d && d >= T && d <= day(6, T),
      range: () => !!d && (!f.from || d >= f.from) && (!f.to || d <= f.to),
    };

    return (f.status === "all" || (f.status === "done") === done) &&
      due[f.due]() &&
      (!f.pr.length || f.pr.includes(i.pr)) &&
      (!f.projects.length || f.projects.includes(i.project || "none")) &&
      hasTags(i, f.tags, f.tagMode)
      ? d
      : null;
  }

  function move(S, id, from, date, start) {
    let i = S.items.find((x) => x.id === id);
    if (!i) return;

    if (i.repeat) {
      const series = i;
      i.skip.push(from);
      i = {
        ...i,
        id: uid(),
        repeat: "",
        skip: [],
        doneDates: [],
        done: i.doneDates.includes(from),
        tags: [...i.tags],
        subs: i.subs.map((s) => ({
          ...mkSub(s.title),
          done: subDone(series, s, from),
        })),
      };
      S.items.push(i);
    }

    i.date = date;
    i.start = start;
    return i;
  }

  // New tag names found in the text are appended to `tags`.
  function parse(text, projects, T, date = "", tags = []) {
    const o = { date };
    let t = " " + text + " ";

    const take = (re, fn) =>
      (t = t.replace(re, (m, x, y) => (fn(x, y) === false ? m : " ")));

    take(/\s!([1-3])(?=\s)/, (x) => {
      o.pr = +x;
    });

    take(/\s(today|tomorrow)(?=\s)/i, (x) => {
      o.date = day(x.toLowerCase() === "today" ? 0 : 1, T);
    });

    take(/\s@([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, (h, m) => {
      o.start = h * 60 + +m;
      o.date = o.date || T;
    });

    take(/\s(\d+)m(?=\s)/, (x) => {
      o.dur = Math.min(720, Math.max(15, +x));
    });

    take(/\s#(\S+)/, (x) => {
      const p = projects.find((p) =>
        p.name.toLowerCase().replace(/ /g, "").startsWith(x.toLowerCase()),
      );

      if (!p) return false;
      o.project = p.id;
    });

    const names = [];
    t = t.replace(/\s@(\p{L}[\p{L}\p{N}_-]*)(?=\s)/gu, (m, name) => {
      names.push(name);
      return " ";
    });

    if (!t.trim()) return null;
    o.tags = [...new Set(names.map((n) => addTag(tags, n)))];
    return mk(t.trim(), o);
  }

  function clean(data) {
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.projects))
      throw new Error("Not a freeFlow data file");

    const str = (v) => (typeof v === "string" ? v : ""),
      id = (v) => (/^[\w-]+$/.test(v) ? v : uid()),
      isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v),
      num = (v, lo, hi, d) =>
        Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d,
      dates = (a) => (Array.isArray(a) ? a.filter(isDate) : []);

    const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

    const tags = [],
      tagIds = new Map();
    list(data.tags).forEach((t) => {
      const name = tagName(str(t.name));
      if (!name) return;
      let kept = findTag(tags, name);
      if (!kept)
        tags.push(
          (kept = {
            id: id(t.id),
            name,
            color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : COLORS[0],
          }),
        );
      tagIds.set(t.id, kept.id);
    });
    const mapTags = (a) => [
      ...new Set(
        list(a)
          .map((x) => tagIds.get(x))
          .filter(Boolean),
      ),
    ];

    const projects = data.projects.map((p) => ({
      id: id(p.id),
      name: str(p.name) || "Untitled",
      color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#9d8cff",
    }));

    const items = data.items.map((i) => {
      const date = isDate(i.date) ? i.date : "";

      return mk(str(i.title) || "Untitled", {
        id: id(i.id),
        type: i.type === "event" ? "event" : "task",
        desc: str(i.desc),
        date,
        start: date ? num(i.start, 0, 1439, null) : null,
        dur: num(i.dur, 15, 720, 30),
        pr: num(i.pr, 0, 3, 0),
        project: projects.some((p) => p.id === i.project) ? i.project : "",
        done: i.done === true,
        repeat: date && ["daily", "weekly"].includes(i.repeat) ? i.repeat : "",
        doneDates: dates(i.doneDates),
        skip: dates(i.skip),
        tags: mapTags(i.tags),
        subs: list(i.subs).map((s) => ({
          id: id(s.id),
          title: str(s.title) || "Untitled",
          done: s.done === true,
          doneDates: dates(s.doneDates),
        })),
      });
    });

    const oneOf = (v, a) => (a.includes(v) ? v : a[0]);
    const views = list(data.views).map((v) => {
      const f = v.filter || {};
      return {
        id: id(v.id),
        name: str(v.name) || "Untitled",
        filter: {
          status: oneOf(f.status, ["open", "done", "all"]),
          due: oneOf(f.due, [
            "any",
            "overdue",
            "today",
            "week",
            "none",
            "range",
          ]),
          from: isDate(f.from) ? f.from : "",
          to: isDate(f.to) ? f.to : "",
          pr: [0, 1, 2, 3].filter(
            (n) => Array.isArray(f.pr) && f.pr.includes(n),
          ),
          projects: list(f.projects).filter(
            (p) => p === "none" || projects.some((x) => x.id === p),
          ),
          tags: mapTags(f.tags),
          tagMode: oneOf(f.tagMode, ["any", "all"]),
        },
      };
    });

    return { projects, items, tags, views };
  }

  return {
    uid,
    day,
    mk,
    on,
    isDone,
    nextD,
    toggle,
    move,
    parse,
    clean,
    COLORS,
    mkSub,
    subDone,
    toggleSub,
    progress,
    tagName,
    findTag,
    addTag,
    emptyFilter,
    hasTags,
    match,
  };
})();

if (typeof module !== "undefined") module.exports = Core;
