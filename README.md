# freeFlow

Local-first planner and time blocker. Open `index.html` in a modern browser. No install, build, account or network.

## Layout

- `js/core.js`: data rules (recurrence, scheduling, quick capture, validation), no DOM
- `js/store.js`: persistence, undo, export
- `js/ui.js`: main interface, shortcuts and dialogs
- `js/subtasks-ui.js`, `js/tags-ui.js`, `js/views-ui.js`: feature interfaces
- `style.css`: appearance
- `test.js`: `node test.js`

## Organization

- **Subtasks:** one level, stored inside the parent task. They are deleted and restored with it. Completing the parent leaves them unchanged. On repeating tasks, completion is tracked per occurrence.
- **Tags:** single words, unique regardless of case, independent of projects. Tasks only.
- **Custom views:** saved filters. Options within a group match any of them; groups are combined. Deleting a project or tag removes it from views, which can widen their results.

## Your data

Data is kept in this browser’s localStorage. Clearing site data removes it, so use **Export data** regularly. The export is readable JSON; **Import data** replaces the current data.

## Decisions

- Classic scripts, not ES modules, so the app also opens straight from disk.
- No dependencies.
- For Tauri: swap `disk` in `store.js` for file storage, use native dialogs for export and import, and add a content security policy.
