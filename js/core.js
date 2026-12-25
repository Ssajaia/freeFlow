// Pure data logic: no DOM, no storage. A future CLI can require() this file.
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
  // Moving one occurrence of a series detaches it into a one-off item.
  function move(S, id, from, date, start) {
    let i = S.items.find((x) => x.id === id);
    if (!i) return;
    if (i.repeat) {
      i.skip.push(from);
      i = {
        ...i,
        id: uid(),
        repeat: "",
        skip: [],
        doneDates: [],
        done: i.doneDates.includes(from),
      };
      S.items.push(i);
    }
    i.date = date;
    i.start = start;
    return i;
  }
  function parse(text, projects, T, date = "") {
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
    return t.trim() ? mk(t.trim(), o) : null;
  }
  // Validate anything read from disk or imported; throws if it is not freeFlow data.
  function clean(data) {
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.projects))
      throw new Error("Not a freeFlow data file");
    const str = (v) => (typeof v === "string" ? v : ""),
      id = (v) => (/^[\w-]+$/.test(v) ? v : uid()),
      isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v),
      num = (v, lo, hi, d) =>
        Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d,
      dates = (a) => (Array.isArray(a) ? a.filter(isDate) : []);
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
      });
    });
    return { projects, items };
  }
  function sample(T) {
    const P = [
      ["app", "freeFlow", "#9d8cff"],
      ["me", "Personal", "#f0b562"],
    ].map(([id, name, color]) => ({ id, name, color }));
    return {
      projects: P,
      items: [
        mk("Example: plan the day", {
          date: T,
          start: 540,
          dur: 15,
          repeat: "daily",
        }),
        mk("Example: focus block", {
          date: T,
          start: 600,
          dur: 90,
          pr: 1,
          project: "app",
        }),
        mk("Example: team call", {
          type: "event",
          date: T,
          start: 780,
          dur: 45,
        }),
        mk("Example: drag me onto the calendar", { date: T, pr: 2 }),
        mk("Example: an unscheduled idea", { project: "me" }),
      ],
    };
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
    sample,
  };
})();
if (typeof module !== "undefined") module.exports = Core;
