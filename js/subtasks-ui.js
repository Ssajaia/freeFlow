// Subtasks: inline list in task rows, and the fields in the task dialog.
const expanded = new Set();

function subToggle(i, d) {
  const [done, all] = Core.progress(i, d);
  return all
    ? `<button class="lnk" data-a="subs" data-fk="subs-${i.id}" aria-expanded="${expanded.has(i.id)}">${expanded.has(i.id) ? "▾" : "▸"} ${done}/${all} completed</button>`
    : "";
}

function subList(i, d) {
  if (!expanded.has(i.id)) return "";
  const items = i.subs
    .map((s) => {
      const done = Core.subDone(i, s, d);
      return `<div class="sub ${done ? "done" : ""}"><button class="ck" data-a="subdone" data-s="${s.id}" data-fk="ck-${s.id}" aria-label="Toggle subtask">${done ? "✓" : ""}</button><input class="st nm" data-s="${s.id}" data-fk="st-${s.id}" value="${esc(s.title)}" aria-label="Subtask title"><button data-a="subdel" data-s="${s.id}" aria-label="Delete subtask">×</button></div>`;
    })
    .join("");
  return `<div class="subs" data-owner="${i.id}" data-d="${d}">${items}<input class="sa" data-fk="sa-${i.id}" placeholder="Add subtask" aria-label="Add subtask"></div>`;
}

function focusKey() {
  const key = document.activeElement?.dataset?.fk;
  if (!key) return null;
  const all = [...document.querySelectorAll(`[data-fk="${key}"]`)];
  return [key, all.indexOf(document.activeElement)];
}

function restoreFocus(focus) {
  if (!focus) return;
  document
    .querySelectorAll(`[data-fk="${focus[0]}"]`)
    [focus[1]]?.focus({ preventScroll: true });
}

function toggleSubs(id) {
  expanded.has(id) ? expanded.delete(id) : expanded.add(id);
  render();
}

function openSubs(id, d) {
  expanded.add(id);
  sel = id;
  render();
  document
    .querySelector(`.subs[data-owner="${id}"][data-d="${d}"] .sa`)
    ?.focus();
}

function subActions(b) {
  const box = b.closest(".subs"),
    i = box && get(box.dataset.owner),
    s = i?.subs.find((x) => x.id === b.dataset.s);
  return {
    subdone: () => {
      Core.toggleSub(i, s, box.dataset.d || nextD(i));
      save("Subtask updated");
    },
    subdel: () => {
      i.subs = i.subs.filter((x) => x !== s);
      save("Subtask deleted");
    },
  };
}

document.addEventListener("keydown", (e) => {
  const t = e.target;
  if (!t.matches(".sa,.st")) return;
  if (e.key === "Escape") {
    t.value = t.defaultValue;
    t.blur();
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (t.matches(".st")) return t.blur();
    const title = t.value.trim(),
      i = get(t.closest(".subs").dataset.owner);
    if (!title) return;
    i.subs.push(Core.mkSub(title));
    t.value = "";
    save("Subtask added");
  }
});

// Renaming does not re-render, so the click that caused the blur is not lost.
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!t.matches(".st")) return;
  const i = get(t.closest(".subs").dataset.owner),
    s = i.subs.find((x) => x.id === t.dataset.s),
    title = t.value.trim();
  if (!title) return (t.value = s.title);
  s.title = title;
  document
    .querySelectorAll(`.st[data-s="${s.id}"]`)
    .forEach((x) => (x.value = x.defaultValue = title));
  toast(
    Store.commit()
      ? "Subtask renamed (U to undo)"
      : "Not saved: browser storage failed. Export your data now.",
  );
});

function detailFields(i, d) {
  const sub = (s) => editorSub(s, Core.subDone(i, s, d));
  const tags = S.tags
    .map((t) => tagCheck(t.id, t.name, t.color, i.tags.includes(t.id)))
    .join("");
  return `<div class="w details"><fieldset><legend>Tags</legend><div class="chips" id="tagpick">${tags}</div><input id="newtag" placeholder="Add tag" aria-label="Add tag"></fieldset><fieldset><legend>Subtasks</legend><div id="subedit">${i.subs.map(sub).join("")}</div><input id="newsub" placeholder="Add subtask" aria-label="Add subtask"></fieldset></div>`;
}

const editorSub = (s, done) =>
  `<div class="sub" data-s="${s.id}"><input type="checkbox" ${done ? "checked" : ""} aria-label="Completed"><input class="title" value="${esc(s.title)}" aria-label="Subtask title"><button type="button" aria-label="Delete subtask">×</button></div>`;

// Wires the dialog fields and returns a function that writes them to the task.
function bindDetails(i, d) {
  const form = dlg.querySelector("form"),
    list = $("#subedit"),
    pick = $("#tagpick"),
    newSub = $("#newsub"),
    newTag = $("#newtag"),
    showForTasks = () => {
      form.querySelector(".details").hidden = form.type.value === "event";
    };
  const addSub = () => {
    const title = newSub.value.trim();
    if (title)
      list.insertAdjacentHTML("beforeend", editorSub(Core.mkSub(title), false));
    newSub.value = "";
    return title;
  };
  const addTag = () => {
    const name = Core.tagName(newTag.value);
    newTag.value = "";
    if (!name) return false;
    const old = Core.findTag(S.tags, name),
      value = old ? old.id : "new:" + name,
      box = [...pick.querySelectorAll("input")].find(
        (x) => x.value.toLowerCase() === value.toLowerCase(),
      );
    if (box) box.checked = true;
    else
      pick.insertAdjacentHTML(
        "beforeend",
        tagCheck(value, name, "#9092ab", true),
      );
    return true;
  };
  newSub.onkeydown = (e) => {
    if (e.key === "Enter" && addSub()) e.preventDefault();
  };
  newTag.onkeydown = (e) => {
    if (e.key === "Enter" && addTag()) e.preventDefault();
  };
  list.onclick = (e) => e.target.closest("button")?.parentElement.remove();
  form.type.onchange = showForTasks;
  showForTasks();

  return (task) => {
    // Events keep whatever tags and subtasks they had as tasks.
    if (task.type === "event") return;
    addSub();
    addTag();
    task.tags = [...pick.querySelectorAll("input:checked")].map((x) =>
      x.value.startsWith("new:")
        ? Core.addTag(S.tags, x.value.slice(4))
        : x.value,
    );
    task.subs = [...list.children].flatMap((el) => {
      const title = el.querySelector(".title").value.trim();
      if (!title) return [];
      const s = task.subs.find((x) => x.id === el.dataset.s) || {
        ...Core.mkSub(title),
        id: el.dataset.s,
      };
      s.title = title;
      const done = el.querySelector("[type=checkbox]").checked;
      const date = d || task.date;
      if (done !== Core.subDone(task, s, date)) Core.toggleSub(task, s, date);
      return [s];
    });
  };
}
