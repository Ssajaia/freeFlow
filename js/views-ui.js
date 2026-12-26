// Custom views: saved filters over the task list.
const viewNav = () =>
  "<small>Views</small>" +
  S.views
    .map(
      (v) =>
        `<button class="${V === "view:" + v.id ? "on" : ""}" data-a="go" data-v="view:${v.id}">${esc(v.name)}</button>`,
    )
    .join("") +
  '<button data-a="newview">+ New view</button>';

function viewBody(view) {
  const rows = S.items
    .map((i) => [i, Core.match(i, view.filter, T)])
    .filter(([, d]) => d !== null)
    .sort(
      ([a, x], [b, y]) =>
        (x || "9").localeCompare(y || "9") || (a.pr || 9) - (b.pr || 9),
    )
    .map(([i, d]) => row(i, d))
    .join("");
  return `<div class="list">${rows || "<p>No tasks match this view.</p>"}</div>`;
}

function viewForm(id) {
  const view = S.views.find((v) => v.id === id),
    f = view?.filter || Core.emptyFilter();
  const select = (name, label, options) =>
    `<label>${label}<select name="${name}">${options.map(([v, n]) => `<option value="${v}" ${f[name] === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
  const checks = (name, label, options) =>
    `<fieldset class="w"><legend>${label}</legend><div class="chips">${options.map(([v, n]) => `<label class="tag"><input type="checkbox" name="${name}" value="${v}" ${f[name].includes(v) ? "checked" : ""}>${esc(n)}</label>`).join("")}</div></fieldset>`;
  dlg.innerHTML = `<form><label class="w">View name<input name="name" required value="${esc(view?.name || "")}"></label>${select(
    "status",
    "Completion",
    [
      ["open", "Open"],
      ["done", "Done"],
      ["all", "All"],
    ],
  )}${select("due", "Due date", [
    ["any", "Any"],
    ["overdue", "Overdue"],
    ["today", "Today"],
    ["week", "Next 7 days"],
    ["none", "No date"],
    ["range", "Date range"],
  ])}<label class="range">From<input type="date" name="from" value="${f.from}"></label><label class="range">To<input type="date" name="to" value="${f.to}"></label>${checks(
    "pr",
    "Priority",
    [
      [1, "P1"],
      [2, "P2"],
      [3, "P3"],
      [0, "None"],
    ],
  )}${checks("projects", "Projects", [["none", "No project"], ...S.projects.map((p) => [p.id, p.name])])}${
    S.tags.length
      ? checks(
          "tags",
          "Tags",
          S.tags.map((t) => [t.id, t.name]),
        ) +
        select("tagMode", "Tag matching", [
          ["any", "Any selected tag"],
          ["all", "All selected tags"],
        ])
      : ""
  }<p class="w hint">Leave a group unchecked to include everything.</p><button class="p">Save</button><button type="button" data-a="close">Cancel</button></form>`;
  const form = dlg.querySelector("form"),
    range = () =>
      form
        .querySelectorAll(".range")
        .forEach((e) => (e.hidden = form.due.value !== "range"));
  form.due.onchange = range;
  range();
  form.onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(form),
      name = d.get("name").trim();
    if (!name) return;
    const filter = {
      status: d.get("status"),
      due: d.get("due"),
      from: d.get("from"),
      to: d.get("to"),
      pr: d.getAll("pr").map(Number),
      projects: d.getAll("projects"),
      tags: d.getAll("tags"),
      tagMode: d.get("tagMode") || "any",
    };
    const saved = view || { id: Core.uid() };
    Object.assign(saved, { name, filter });
    if (!view) S.views.push(saved);
    V = "view:" + saved.id;
    dlg.close();
    save("View saved");
  };
  dlg.showModal();
}

function delView(id) {
  S.views = S.views.filter((v) => v.id !== id);
  save("View deleted, tasks kept");
}
