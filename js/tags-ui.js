// Tags: chips, the list filter bar and tag management.
let tagSel = [],
  tagMode = "any";

const tagChips = (i) =>
  i.tags
    .map((id) => S.tags.find((t) => t.id === id))
    .filter(Boolean)
    .map(
      (t) => `<span class="tag" style="--c:${t.color}">${esc(t.name)}</span>`,
    )
    .join(" ");

const tagCheck = (value, name, color, checked) =>
  `<label class="tag" style="--c:${color}"><input type="checkbox" value="${esc(value)}" ${checked ? "checked" : ""}>${esc(name)}</label>`;

const searchText = (i) =>
  [
    i.desc,
    ...(i.type === "task"
      ? [
          ...S.tags.filter((t) => i.tags.includes(t.id)).map((t) => t.name),
          ...i.subs.map((s) => s.title),
        ]
      : []),
  ].join(" ");

function pruneFilters() {
  tagSel = tagSel.filter((id) => S.tags.some((t) => t.id === id));
  if (F && !S.projects.some((p) => p.id === F)) F = "";
}

function tagBar() {
  if (!S.tags.length) return "";
  const chips = S.tags
    .map(
      (t) =>
        `<button class="tag ${tagSel.includes(t.id) ? "on" : ""}" style="--c:${t.color}" data-a="tag" data-v="${t.id}" data-fk="tag-${t.id}" aria-pressed="${tagSel.includes(t.id)}">${esc(t.name)}</button>`,
    )
    .join("");
  const mode =
    tagSel.length > 1
      ? `<button data-a="tagmode">Match ${tagMode}</button>`
      : "";
  return `<div class="chips">${chips}${mode}<button class="lnk" data-a="tags">Manage tags</button></div>`;
}

function toggleTag(id) {
  tagSel = tagSel.includes(id)
    ? tagSel.filter((x) => x !== id)
    : [...tagSel, id];
  render();
}

function tagForm() {
  const rows = S.tags
    .map(
      (t) =>
        `<div class="w sub" data-s="${t.id}"><input type="color" value="${t.color}" aria-label="Tag color"><input class="title" required value="${esc(t.name)}" aria-label="Tag name"><button type="button" data-a="deltag" data-v="${t.id}">Delete</button></div>`,
    )
    .join("");
  dlg.innerHTML = `<form><div class="w">${rows}</div><input class="w" id="tagname" placeholder="New tag" aria-label="New tag"><button class="p">Save</button><button type="button" data-a="close">Cancel</button></form>`;
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const edits = [...e.target.querySelectorAll("[data-s]")].map((el) => ({
      id: el.dataset.s,
      name: Core.tagName(el.querySelector(".title").value),
      color: el.querySelector("[type=color]").value,
    }));
    const names = edits.map((x) => x.name.toLowerCase());
    if (names.some((n) => !n) || new Set(names).size !== names.length)
      return toast("Tag names must be unique and not empty");
    edits.forEach((x) =>
      Object.assign(
        S.tags.find((t) => t.id === x.id),
        x,
      ),
    );
    Core.addTag(S.tags, $("#tagname").value);
    dlg.close();
    save("Tags saved");
  };
  if (!dlg.open) dlg.showModal();
}

function delTag(id) {
  S.tags = S.tags.filter((t) => t.id !== id);
  [...S.items, ...S.views.map((v) => v.filter)].forEach((x) => {
    x.tags = x.tags.filter((t) => t !== id);
  });
  dlg.close();
  save("Tag deleted");
}
