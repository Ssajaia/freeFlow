# freeFlow keybindings

Single-key shortcuts work when no dialog is open and you aren’t typing in a field.

## Anywhere

| Key                      | Action                                                               |
| ------------------------ | -------------------------------------------------------------------- |
| `Ctrl` + `K` / `⌘` + `K` | Open search and command palette (also works while typing in a field) |
| `/`                      | Open search and command palette                                      |
| `N`                      | New task                                                             |
| `U`                      | Undo the last change                                                 |
| `?`                      | Show the shortcuts help                                              |

## Switch views

| Key | View     |
| --- | -------- |
| `1` | Today    |
| `2` | Inbox    |
| `3` | Tasks    |
| `4` | Calendar |
| `5` | Projects |

## Task lists

| Key                     | Action                                            |
| ----------------------- | ------------------------------------------------- |
| `J`                     | Select the next row                               |
| `K`                     | Select the previous row                           |
| `X`                     | Complete or reopen the selected task (not events) |
| `E` or `Enter`          | Edit the selected item                            |
| `Delete` or `Backspace` | Delete the selected item (`U` brings it back)     |

## Calendar

| Key                     | Action                                          |
| ----------------------- | ----------------------------------------------- |
| `Tab` / `Shift` + `Tab` | Move focus between controls and calendar blocks |
| `Enter`                 | Edit the focused block                          |

## Command palette

| Key       | Action                                       |
| --------- | -------------------------------------------- |
| `↑` / `↓` | Move through results                         |
| `Enter`   | Run the highlighted command or open the item |
| `Esc`     | Close                                        |

## Quick capture and dialogs

| Key                                 | Action           |
| ----------------------------------- | ---------------- |
| `Enter` in the quick capture box    | Add the task     |
| `Enter` in a single-line form field | Save             |
| `Esc`                               | Close the dialog |

The quick capture box keeps focus after adding a task. Press `Tab` or click elsewhere before using single-key shortcuts.

## Quick capture syntax

These aren’t keybindings, but you can type them in the quick capture box.

| Token               | Meaning                                                  |
| ------------------- | -------------------------------------------------------- |
| `@14:00`            | Start time (today, unless you give a date)               |
| `45m`               | Duration in minutes                                      |
| `!1`, `!2`, `!3`    | Priority: high, medium, low                              |
| `#project`          | Project, matched by the start of its name without spaces |
| `today`, `tomorrow` | Date                                                     |

Example: `Call Ana tomorrow @16:00 30m !2 #Personal`
