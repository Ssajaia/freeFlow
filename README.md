# freeFlow

Local-first planner and time blocker. Open `index.html` in a modern browser. No install, build, account or network.

## Layout

- `js/core.js`: data rules (recurrence, scheduling, quick capture, validation), no DOM
- `js/store.js`: persistence, undo, export
- `js/ui.js`, `style.css`: interface
- `test.js`: `node test.js`

## Your data

Data is kept in this browser’s localStorage. Clearing site data removes it, so use **Export data** regularly. The export is readable JSON; **Import data** replaces the current data.

## Decisions

- Classic scripts, not ES modules, so the app also opens straight from disk.
- No dependencies.
- For Tauri: swap `disk` in `store.js` for file storage, use native dialogs for export and import, and add a content security policy.
