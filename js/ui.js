const { day, mk, on, isDone, parse } = Core,
  $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  hm = (m) =>
    m == null
      ? ""
      : String((m / 60) | 0).padStart(2, 0) +
        ":" +
        String(m % 60).padStart(2, 0),
  fmt = (d, o = { weekday: "short", month: "short", day: "numeric" }) =>
    new Date(d + "T12:00").toLocaleDateString("en", o);
let T = day(0),
  S = Store.load(),
  V = "today",
  D = T,
  span = 7,
  F = "",
  filt = "open",
  sel = "",
  shown = "",
  resized = false;
const get = (id) => S.items.find((i) => i.id === id),
  proj = (id) => S.projects.find((p) => p.id === id),
  nextD = (i) => Core.nextD(i, T);
function toast(m) {
  const t = $("#toast");
  t.textContent = m;
  t.className = "on";
  clearTimeout(t.h);
  t.h = setTimeout(() => (t.className = ""), 3000);
}
function save(m) {
  const ok = Store.commit();
  render();
  toast(
    ok
      ? m + " (U to undo)"
      : "Not saved: browser storage failed. Export your data now.",
  );
}
function redo() {
  const s = Store.redo();
  if (!s) return toast("Nothing to redo");
  S = s;
  render();
  toast("Redone");
}
function undo() {
  const s = Store.undo();
  if (!s) return toast("Nothing to undo");
  S = s;
  render();
  toast("Undone");
}
function toggle(id, d) {
  const i = get(id);
  if (!i || i.type === "event") return;
  save(Core.toggle(i, d || nextD(i)) ? "Completed" : "Reopened");
}
function del(id) {
  S.items = S.items.filter((i) => i.id !== id);
  save("Deleted");
}
function move(id, from, date, start) {
  if (Core.move(S, id, from || nextD(get(id)), date, start))
    save("Scheduled " + fmt(date) + " " + hm(start));
}
function download() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([Store.export()], { type: "application/json" }),
  );
  a.download = `freeflow-${T}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function upload() {
  const f = document.createElement("input");
  f.type = "file";
  f.accept = ".json";
  f.onchange = async () => {
    try {
      const data = JSON.parse(await f.files[0].text());
      S = Store.replace(data);
      render();
      toast("Imported (U to undo)");
    } catch (e) {
      toast("Import failed: " + e.message);
    }
  };
  f.click();
}
function wipe() {
  {
    dlg.innerHTML =
      '<p>Erase every task, event, project, tag and view? Export first if you want a copy.</p><p style="margin-top:12px"><button class="p" data-a="erase">Erase all data</button> <button data-a="close">Cancel</button></p>';
    dlg.showModal();
  }
}
function row(i, d = nextD(i)) {
  const p = proj(i.project),
    ev = i.type === "event",
    done = !ev && isDone(i, d);
  return `<div class="task"><div class="row ${done ? "done" : ""} ${sel === i.id ? "sel" : ""}" draggable="true" data-id="${i.id}" data-d="${d}">${ev ? '<span class="ck p2" style="flex:none">◆</span>' : `<button class="ck p${i.pr}" data-a="done" aria-label="Toggle complete">${done ? "✓" : ""}</button>`}<span><span class="nm">${esc(i.title)}</span><small>${[ev ? "Event" : i.pr ? `<b class="p${i.pr}">P${i.pr}</b>` : "", d ? (d < T && !done ? '<b class="p1">Overdue</b> ' : "") + fmt(d) + " " + hm(i.start) : "", i.repeat ? "↻ " + i.repeat : "", p ? `<span style="color:${p.color}">#${esc(p.name)}</span>` : "", ev ? "" : tagChips(i), ev ? "" : subToggle(i, d)].filter(Boolean).join(" &nbsp; ")}</small></span><span class="act">${d !== T ? '<button data-a="today">Today</button>' : ""}${ev ? "" : '<button data-a="addsub">Add subtask</button>'}<button data-a="edit">Edit</button><button data-a="del">Delete</button></span></div>${ev ? "" : subList(i, d)}</div>`;
}
const sect = (n, a, d) =>
  a.length
    ? `<h3>${n} (${a.length})</h3>` + a.map((i) => row(i, d)).join("")
    : "";
function calendar(days, cls = "") {
  const n = new Date(),
    now = n.getHours() * 60 + n.getMinutes(),
    y = (m) => m * 0.8;
  return `<div class="cal ${cls}"><div class="cols" style="--w:${days.length > 1 ? 760 : 250}px"><div class="hours">${Array.from({ length: 24 }, (_, h) => `<div>${h}:00</div>`).join("")}</div>${days
    .map((d) => {
      const a = S.items
        .filter((i) => on(i, d) && i.start != null)
        .sort((a, b) => a.start - b.start);
      let ends = [],
        group = [],
        max = 0;
      const flush = () => {
        group.forEach((g) => (g.n = ends.length));
        ends = [];
        group = [];
      };
      const boxes = a.map((i) => {
        if (i.start >= max) flush();
        let c = ends.findIndex((e) => e <= i.start);
        if (c < 0) c = ends.length;
        ends[c] = i.start + i.dur;
        max = Math.max(max, ends[c]);
        const b = { i, c };
        group.push(b);
        return b;
      });
      flush();
      return `<div class="col ${d === T ? "today" : ""}"><div class="dh">${fmt(d, { weekday: "short", day: "numeric" })}</div><div class="grid" data-day="${d}">${boxes.map(({ i, c, n }) => `<div class="ev ${i.type} ${isDone(i, d) ? "done" : ""}" draggable="true" tabindex="0" data-id="${i.id}" data-d="${d}" title="${esc(i.title)}" style="--c:${proj(i.project)?.color || "#9d8cff"};top:${y(i.start)}px;height:${Math.max(20, i.dur * 0.8 - 2)}px;left:${(c / n) * 100}%;width:${100 / n - 1}%">${i.type === "event" ? "◆ " : isDone(i, d) ? "✓ " : ""}${esc(i.title)}<br>${hm(i.start)}–${hm(Math.min(1439, i.start + i.dur))}<span class="rs"></span></div>`).join("")}${d === T ? `<div class="now" style="top:${y(now)}px"></div>` : ""}</div></div>`;
    })
    .join("")}</div></div>`;
}
const views = {
  today: "Today",
  inbox: "Inbox",
  tasks: "Tasks",
  calendar: "Calendar",
  projects: "Projects",
};
function render() {
  const scroll = [...document.querySelectorAll(".list,.cal")].map((e) => [
    e.scrollTop,
    e.scrollLeft,
  ]);
  const focus = focusKey();
  pruneFilters();
  const view = S.views.find((v) => "view:" + v.id === V);
  if (!view && !views[V]) V = "today";
  const tasks = S.items.filter((i) => i.type === "task"),
    inbox = tasks.filter((i) => !i.date && !i.done);
  $("#nav").innerHTML =
    "<b>free<i>Flow</i></b>" +
    Object.entries(views)
      .map(
        ([k, v], n) =>
          `<button class="${V === k ? "on" : ""}" data-a="go" data-v="${k}" title="Press ${n + 1}">${v}${k === "inbox" ? `<span>${inbox.length}</span>` : ""}</button>`,
      )
      .join("") +
    viewNav() +
    "<small>Projects</small>" +
    S.projects
      .map(
        (p) =>
          `<button class="pj" data-a="proj" data-v="${p.id}"><span><span style="color:${p.color}">●</span> ${esc(p.name)}</span></button>`,
      )
      .join("") +
    '<button class="io" data-a="export">Export data</button><button data-a="import">Import data</button><button data-a="wipe">Erase all</button><small>Stored only on this device</small>';
  let h =
      V === "today"
        ? fmt(T, { weekday: "long", month: "long", day: "numeric" })
        : view
          ? esc(view.name)
          : views[V],
    tools = "",
    body;
  if (V === "today") {
    const a = tasks
        .filter((i) => on(i, T))
        .sort((a, b) => (a.pr || 9) - (b.pr || 9)),
      open = a.filter((i) => !isDone(i, T)),
      done = a.length - open.length,
      top = open.filter((i) => i.pr === 1 || i.pr === 2).slice(0, 3);
    body =
      `<div class="list"><div>${done} of ${a.length} done today<div class="bar"><i style="width:${a.length ? (done / a.length) * 100 : 0}%"></i></div></div><input id="q" data-date="${T}">${sect("Priorities", top, T)}${sect(
        "Also today",
        open.filter((i) => !top.includes(i)),
        T,
      )}${sect(
        "Schedule",
        S.items
          .filter((i) => on(i, T) && i.start != null)
          .sort((a, b) => a.start - b.start),
        T,
      )}${sect(
        "Overdue",
        tasks.filter((i) => !i.repeat && !i.done && i.date && i.date < T),
      )}${sect(
        "Upcoming",
        tasks
          .filter((i) => !isDone(i, nextD(i)) && nextD(i) > T)
          .sort((a, b) => nextD(a).localeCompare(nextD(b)))
          .slice(0, 5),
      )}${sect(
        "Completed",
        a.filter((i) => isDone(i, T)),
        T,
      )}</div>` + calendar([T], "rail");
  } else if (view) {
    tools = `<button data-a="editview" data-v="${view.id}">Edit view</button><button data-a="delview" data-v="${view.id}">Delete view</button>`;
    body = viewBody(view);
  } else if (V === "inbox") {
    const shownTasks = inbox.filter((i) => Core.hasTags(i, tagSel, tagMode));
    body = `<div class="list">${tagBar()}<input id="q" placeholder="Capture anything, then press Enter">${shownTasks.map((i) => row(i)).join("") || (inbox.length ? "<p>No tasks match this filter.</p>" : "<p>Inbox zero. Press N to capture something.</p>")}</div>`;
  } else if (V === "tasks") {
    tools =
      ["open", "done", "all"]
        .map(
          (f) =>
            `<button class="${filt === f ? "p" : ""}" data-a="filt" data-v="${f}">${f}</button>`,
        )
        .join("") +
      `<select id="pf" aria-label="Project filter"><option value="">All projects</option>${S.projects.map((p) => `<option value="${p.id}" ${F === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>`;
    const a = tasks.filter(
      (i) =>
        (!F || i.project === F) &&
        Core.hasTags(i, tagSel, tagMode) &&
        (filt === "all" ||
          (filt === "done") === (i.repeat ? i.doneDates.includes(T) : i.done)),
    );
    body = `<div class="list">${tagBar()}${a.map((i) => row(i, filt === "done" && i.repeat ? T : nextD(i))).join("") || "<p>No tasks match this filter.</p>"}</div>`;
  } else if (V === "calendar") {
    tools =
      `<button data-a="nav" data-v="-1" aria-label="Previous">‹</button><button data-a="now">Today</button><button data-a="nav" data-v="1" aria-label="Next">›</button>` +
      [1, 7]
        .map(
          (n) =>
            `<button class="${span === n ? "p" : ""}" data-a="span" data-v="${n}">${n > 1 ? "Week" : "Day"}</button>`,
        )
        .join("") +
      '<button data-a="event">New event</button>';
    const s =
      span === 7 ? day(-((new Date(D + "T12:00").getDay() + 6) % 7), D) : D;
    h = fmt(s, { month: "long", year: "numeric" });
    body = calendar(Array.from({ length: span }, (_, n) => day(n, s)));
  } else if (V === "projects") {
    tools = '<button data-a="newproj">New project</button>';
    body =
      '<div class="list">' +
      (S.projects
        .map((p) => {
          const a = tasks.filter((i) => i.project === p.id && !i.repeat),
            d = a.filter((i) => i.done).length,
            pc = a.length ? Math.round((d / a.length) * 100) : 0;
          return `<div class="card"><b style="color:${p.color}">${esc(p.name)}</b> &nbsp; ${d}/${a.length} done, ${pc}%<div class="bar"><i style="width:${pc}%;background:${p.color}"></i></div><p style="margin-top:10px"><button data-a="proj" data-v="${p.id}">View tasks</button> <button data-a="editproj" data-v="${p.id}">Rename</button> <button data-a="delproj" data-v="${p.id}">Delete</button></p></div>`;
        })
        .join("") || "<p>No projects yet.</p>") +
      "</div>";
  }
  $("#head").innerHTML =
    `<h1>${h}</h1>${tools}<button data-a="palette">Search <kbd>Ctrl K</kbd></button><button class="p" data-a="new">New task</button>`;
  $("#view").innerHTML = body;
  document.querySelectorAll(".list,.cal").forEach((e, n) => {
    if (shown === V && scroll[n]) [e.scrollTop, e.scrollLeft] = scroll[n];
    else if (e.matches(".cal")) e.scrollTop = 336;
  });
  shown = V;
  restoreFocus(focus);
}
const dlg = $("#dlg");
function edit(id, preset = {}) {
  const i = get(id) || mk("", preset),
    opt = (a, v) =>
      a
        .map(
          ([k, n]) =>
            `<option value="${k}" ${k == v ? "selected" : ""}>${esc(n)}</option>`,
        )
        .join("");
  dlg.innerHTML = `<form><label class="w">Title<input name="title" required value="${esc(i.title)}"></label><label class="w">Description (optional)<textarea name="desc">${esc(i.desc)}</textarea></label><label>Type<select name="type">${opt(
    [
      ["task", "Task"],
      ["event", "Event"],
    ],
    i.type,
  )}</select></label><label>Project<select name="project">${opt([["", "None (inbox)"], ...S.projects.map((p) => [p.id, p.name])], i.project)}</select></label><label>Date<input type="date" name="date" value="${i.date}"></label><label>Start time<input type="time" name="start" value="${hm(i.start)}"></label><label>Minutes<input type="number" name="dur" min="15" max="720" step="5" value="${i.dur}"></label><label>Priority<select name="pr">${opt(
    [
      [0, "None"],
      [1, "P1 high"],
      [2, "P2 medium"],
      [3, "P3 low"],
    ],
    i.pr,
  )}</select></label><label class="w">Repeat (changes apply to the whole series)<select name="repeat">${opt(
    [
      ["", "Never"],
      ["daily", "Daily"],
      ["weekly", "Weekly"],
    ],
    i.repeat,
  )}</select></label>${detailFields(i, preset.on || (i.repeat ? nextD(i) : i.date))}<button class="p">Save</button><button type="button" data-a="close">Cancel</button>${i.repeat && preset.on ? '<button type="button" class="w" id="skip">Skip only this occurrence</button>' : ""}</form>`;
  if ($("#skip"))
    $("#skip").onclick = () => {
      i.skip.push(preset.on);
      dlg.close();
      save("Occurrence skipped");
    };
  const details = bindDetails(i, preset.on || (i.repeat ? nextD(i) : i.date));
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.title.trim()) return;
    const t = f.start ? f.start.split(":") : null;
    f.start = t ? t[0] * 60 + +t[1] : null;
    f.dur = +f.dur || 30;
    f.pr = +f.pr;
    if (!f.date && i.date) {
      f.start = null;
      f.repeat = "";
    }
    if (!f.date && (f.start != null || f.repeat || f.type === "event"))
      f.date = T;
    Object.assign(i, f);
    details(i);
    if (!get(i.id)) S.items.push(i);
    dlg.close();
    save("Saved");
  };
  dlg.showModal();
}
function go(v) {
  V = v;
  sel = "";
  render();
}
function capture(text, date) {
  const i = parse(text, S.projects, T, date, S.tags);
  if (i) {
    S.items.push(i);
    save("Added");
  }
}
function palette() {
  dlg.innerHTML =
    '<input id="cmd" style="width:100%" placeholder="Search tasks or run a command" autocomplete="off"><div id="res"></div>';
  dlg.showModal();
  let n = 0,
    hits = [];
  const cmds = [
    ["New task", () => edit()],
    ["New event", () => edit("", { type: "event", date: T, start: 540 })],
    ...Object.entries(views).map(([k, v]) => [
      "Go to " + v,
      () => {
        V = k;
        render();
      },
    ]),
    ["Undo last change", undo],
    ["Redo", redo],
    ["New view", () => viewForm()],
    ["Manage tags", tagForm],
    ...S.views.map((v) => ["Go to " + v.name, () => go("view:" + v.id)]),
    ["Export data", download],
    ["Import data", upload],
    ["Erase all data", wipe],
    ["Show keyboard shortcuts", help],
  ];
  const c = $("#cmd"),
    draw = () => {
      const q = c.value.toLowerCase();
      hits = [
        ...cmds,
        ...S.items.map((i) => [i.title, () => edit(i.id), searchText(i)]),
      ]
        .filter((x) => (x[0] + " " + (x[2] || "")).toLowerCase().includes(q))
        .slice(0, 10);
      $("#res").innerHTML =
        hits
          .map(
            (x, k) =>
              `<button class="${k === n ? "sel" : ""}" data-k="${k}">${esc(x[0])}</button>`,
          )
          .join("") || "<p>No matches.</p>";
    },
    run = (k) => {
      if (hits[k]) {
        dlg.close();
        hits[k][1]();
      }
    };
  c.oninput = () => {
    n = 0;
    draw();
  };
  c.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      n =
        (n + (e.key === "ArrowDown" ? 1 : -1) + hits.length) %
        (hits.length || 1);
      draw();
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(n);
    }
  };
  $("#res").onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (b) run(+b.dataset.k);
  };
  draw();
  c.focus();
}
function help() {
  dlg.innerHTML =
    '<h1>Keyboard shortcuts</h1><p style="white-space:pre-line;margin:12px 0">N: new task\nCtrl/⌘ K or /: search and commands\n1 to 5: switch view\n6 to 9: custom views\nJ / K: select next or previous\nX: complete selected\nS: add subtask to selected\nE or Enter: edit selected\nDelete: remove selected\nU: undo\nShift U: redo\n\nQuick capture understands @HH:MM (time), a number followed by m (minutes), !1 to !3 (priority), #project, @tag, today, tomorrow.\nDrag tasks onto the calendar to block time.</p><button data-a="close">Close</button>';
  dlg.showModal();
}
function projForm(id) {
  const p = proj(id);
  dlg.innerHTML = `<form><label class="w">Project name<input name="n" required value="${esc(p?.name || "")}"></label><button class="p">Save</button><button type="button" data-a="close">Cancel</button></form>`;
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const name = new FormData(e.target).get("n").trim();
    if (!name) return;
    if (p) p.name = name;
    else
      S.projects.push({
        id: uid(),
        name,
        color: ["#9d8cff", "#58d6c0", "#f0b562", "#ff7385", "#69b7ff"][
          S.projects.length % 5
        ],
      });
    dlg.close();
    save("Project saved");
  };
  dlg.showModal();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]"),
    it = e.target.closest("[data-id]"),
    g = e.target.closest(".grid");
  if (!b) {
    if (resized) return;
    if (it) {
      sel = it.dataset.id;
      edit(sel, { on: it.dataset.d });
    } else if (g)
      edit("", {
        date: g.dataset.day,
        start: Math.min(1410, Math.floor(e.offsetY / 24) * 30),
      });
    return;
  }
  const a = b.dataset.a,
    v = b.dataset.v,
    id = it?.dataset.id;
  ({
    done: () => toggle(id, it.dataset.d),
    edit: () => edit(id, { on: it.dataset.d }),
    export: download,
    import: upload,
    wipe,
    erase: () => {
      S.items = [];
      S.projects = [];
      S.tags = [];
      S.views = [];
      F = "";
      dlg.close();
      save("All data erased");
    },
    del: () => del(id),
    today: () => move(id, it.dataset.d, T, get(id).start),
    close: () => dlg.close(),
    new: () => edit(),
    event: () => edit("", { type: "event", date: D, start: 540 }),
    palette,
    newproj: () => projForm(),
    editproj: () => projForm(v),
    delproj: () => {
      S.projects = S.projects.filter((p) => p.id !== v);
      S.items.forEach((i) => {
        if (i.project === v) i.project = "";
      });
      S.views.forEach((w) => {
        w.filter.projects = w.filter.projects.filter((p) => p !== v);
      });
      if (F === v) F = "";
      save("Project deleted, tasks kept");
    },
    go: () => go(v),
    ...subActions(b),
    addsub: () => openSubs(id, it.dataset.d),
    subs: () => toggleSubs(id),
    tag: () => toggleTag(v),
    tagmode: () => {
      tagMode = tagMode === "any" ? "all" : "any";
      render();
    },
    tags: tagForm,
    deltag: () => delTag(v),
    newview: () => viewForm(),
    editview: () => viewForm(v),
    delview: () => delView(v),
    proj: () => {
      F = v;
      V = "tasks";
      filt = "all";
      render();
    },
    filt: () => {
      filt = v;
      render();
    },
    span: () => {
      span = +v;
      render();
    },
    nav: () => {
      D = day(v * span, D);
      render();
    },
    now: () => {
      D = T;
      render();
    },
  })[a]?.();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "pf") {
    F = e.target.value;
    render();
  }
});
document.addEventListener("dragstart", (e) => {
  const it = e.target.closest?.("[data-id]");
  if (it) e.dataTransfer.setData("text", it.dataset.id + "|" + it.dataset.d);
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest(".grid")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  const g = e.target.closest(".grid");
  if (!g) return;
  e.preventDefault();
  const [id, d] = e.dataTransfer.getData("text").split("|"),
    y = e.clientY - g.getBoundingClientRect().top;
  move(
    id,
    d,
    g.dataset.day,
    Math.max(0, Math.min(1425, Math.round(y / 12) * 15)),
  );
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!dlg.open) palette();
    return;
  }
  if (e.target.id === "q" && e.key === "Enter") {
    capture(e.target.value, e.target.dataset.date);
    $("#q")?.focus();
    return;
  }
  if (
    dlg.open ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
    (e.key === "Enter" && e.target.tagName === "BUTTON")
  )
    return;
  if (e.target.closest(".subs")) return;
  const k = e.key.toLowerCase(),
    order = [...Object.keys(views), ...S.views.map((v) => "view:" + v.id)],
    rows = [...document.querySelectorAll(".row")],
    r = rows.find((r) => r.dataset.id === sel);
  if (k === "n") {
    e.preventDefault();
    edit();
  } else if (k === "/") {
    e.preventDefault();
    palette();
  } else if (k === "?") help();
  else if (k === "u") e.shiftKey ? redo() : undo();
  else if (/^[1-9]$/.test(k) && order[k - 1]) go(order[k - 1]);
  else if ((k === "j" || k === "k") && rows.length) {
    const x = rows.indexOf(r);
    sel =
      rows[x < 0 ? 0 : (x + (k === "j" ? 1 : -1) + rows.length) % rows.length]
        .dataset.id;
    render();
    $(".sel")?.scrollIntoView({ block: "nearest" });
  } else if (k === "enter" && e.target.dataset?.id) {
    e.preventDefault();
    edit(e.target.dataset.id);
  } else if (r) {
    if (k === "x") toggle(sel, r.dataset.d);
    else if (k === "s") {
      e.preventDefault();
      if (get(sel).type === "task") openSubs(sel, r.dataset.d);
    } else if (k === "e" || k === "enter") {
      e.preventDefault();
      edit(sel);
    } else if (k === "delete" || k === "backspace") del(sel);
  }
});
document.addEventListener("pointerdown", (e) => {
  if (!e.target.matches(".rs")) return;
  e.preventDefault();
  const el = e.target.parentElement,
    i = get(el.dataset.id),
    y = e.clientY;
  let dur = i.dur;
  resized = true;
  el.draggable = false;
  const mv = (m) => {
      dur = Math.max(
        15,
        Math.min(720, i.dur + Math.round((m.clientY - y) / 12) * 15),
      );
      el.style.height = dur * 0.8 - 2 + "px";
    },
    up = () => {
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      setTimeout(() => (resized = false));
      el.draggable = true;
      if (dur !== i.dur) {
        i.dur = dur;
        save(i.repeat ? "Resized whole series" : "Resized");
      }
    };
  addEventListener("pointermove", mv);
  addEventListener("pointerup", up);
});
addEventListener("storage", (e) => {
  if (e.key === Store.KEY) {
    S = Store.load();
    render();
  }
});
setInterval(() => {
  const n = day(0);
  if (n !== T) {
    if (D === T) D = n;
    T = n;
  }
  if (
    !dlg.open &&
    !resized &&
    !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)
  )
    render();
}, 60000);
render();
if (Store.warning()) toast(Store.warning());
