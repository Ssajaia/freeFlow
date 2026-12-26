// The only file that touches persistence. Replace `disk` to store a real file under Tauri.
const Store = (() => {
  const C = typeof module !== "undefined" ? require("./core.js") : Core,
    KEY = "freeflow-data";
  const disk = {
    read: (k) => localStorage.getItem(k),
    write: (k, v) => localStorage.setItem(k, v),
  };
  let state,
    last,
    hist = [],
    future = [],
    warning = "";
  function persist() {
    try {
      disk.write(KEY, last);
      return true;
    } catch {
      return false;
    }
  }
  function load() {
    let raw = null;
    try {
      raw = disk.read(KEY) ?? disk.read("freeflow-v1");
      state = C.clean(raw ? JSON.parse(raw) : { projects: [], items: [] });
    } catch {
      state = C.clean({ projects: [], items: [] });
      warning = "Saved data could not be read.";
      try {
        if (raw)
          (disk.write(KEY + "-unreadable", raw),
            (warning += " A copy was kept."));
      } catch {}
    }
    last = JSON.stringify(state);
    hist = [];
    future = [];
    return state;
  }
  function commit() {
    hist.push(last);
    future = [];
    if (hist.length > 50) hist.shift();
    last = JSON.stringify(state);
    return persist();
  }
  function undo() {
    if (!hist.length) return null;
    future.push(last);
    last = hist.pop();
    state = JSON.parse(last);
    persist();
    return state;
  }
  function redo() {
    if (!future.length) return null;
    hist.push(last);
    last = future.pop();
    state = JSON.parse(last);
    persist();
    return state;
  }
  function replace(data) {
    state = C.clean(data);
    commit();
    return state;
  }
  return {
    load,
    commit,
    undo,
    redo,
    replace,
    export: () => JSON.stringify(state, null, 2),
    warning: () => warning,
    KEY,
  };
})();
if (typeof module !== "undefined") module.exports = Store;
