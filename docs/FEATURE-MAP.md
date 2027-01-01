# Feature Map

> Quick navigation for contributors. Paths below refer to the active root application unless explicitly marked otherwise.

| Feature / concern | Primary implementation | Supporting files / notes |
|---|---|---|
| App shell, shared DOM helpers, state, render/navigation | `index.html`, `app-core.js` | Script order is documented in `ARCHITECTURE.md`. |
| Arabic/English UI strings and language preference | `data.js`, `app-core.js` | Translation table `T`; language preference keys are in `data.js`. |
| Theme, palette, display preferences | `app-core.js`, `data.js` | `styles-base.css`; palette tokens are defined in `data.js`. |
| Local library and book actions | `app-library.js` | Shared model and persistence are in `data.js` / `app-core.js`. |
| Categories, shelves, shelf arrangement | `app-library.js` | Shelf/category presentation uses `styles-base.css`. Drag to reorder: `holdable()` / `moveBook()`, test `tests/book-move.test.js`. |
| Library search | `app-library.js` | `findIn()`, `searchBooks()`, `searchBox()`; tests in `tests/search-priority.test.js`. |
| Book cover creation/editing | `app-editor.js` | Cover studio styles in `styles-editor.css`; cover data helpers in `data.js`. |
| Content block rendering and inline formatting | `app-editor.js` | Includes mixed-script direction and marked-term styling; CSS in `styles-editor.css`. |
| Chapter and block editing/reordering/deletion | `app-editor.js` | Shared state and persistence in `app-core.js`. |
| Mindmap and diagram parsing/rendering | `app-editor.js` | Editor controls and SVG layout; tests: `mindmap-editor.test.js`, `mindmap-layout.test.js`. |
| Flow reader and reading preferences | `app-reader.js` | Reader styles in `styles-reader.css`; local preference storage. |
| Bookmarks and reading position | `app-reader.js` | Stored in localStorage; block/chapter IDs are anchors. |
| Contents and paper pagination | `app-reader.js` | Page map is temporary and derived from current layout. |
| Browser print / Save as PDF | `app-reader.js`, `app-io.js` | Print layout in `styles-reader.css`; PDF is browser print output. |
| Project JSON import/export | `app-io.js`, `data.js` | Validator and serializer in `data.js`; tests should protect schema compatibility. |
| Pasted text, Markdown, content JSON import | `app-io.js` | Preview and insertion flow; local parsing only. |
| Share-link encode/decode | `app-io.js` | Payload validation uses project parser. |
| IndexedDB and legacy migration | `data.js`, `app-core.js` | Legacy DB is read-only; active DB writes in core. |
| Autosave, revision conflicts, undo, session restore | `app-core.js` | Backup snapshot callback is called after successful saves. |
| Internal and external backup, validation, restore | `app-backup.js` | Uses IndexedDB helpers and `parseProject()`; File System Access API is optional. |
| Offline shell and service-worker updates | `sw.js`, `app-core.js` | Update cache asset list when root shell assets change. |
| Global visual tokens and shared components | `styles-base.css` | UI design intent in `design.md`. |
| Editor and cover styling | `styles-editor.css` | UI craft guidance in `SKILL.md` and `.agents/skills/unslop/`. |
| Reader, pagination, and print styling | `styles-reader.css` | Motion guidance in `MOTION_AND_LOADING.md`. |

## Existing focused tests

Run all with:

```sh
for f in tests/*.test.js; do node "$f" || exit 1; done
```

| Test file | Coverage |
|---|---|
| `tests/categories.test.js` | Category behavior |
| `tests/diagram-parser.test.js` | Diagram parsing |
| `tests/mindmap-editor.test.js` | Mindmap hierarchy, add/delete subtree, root protection |
| `tests/text-rendering.test.js` | Mixed Arabic/Latin runs, quoted text, and formula detection |
| `tests/mindmap-layout.test.js` | Compact/tree layouts, wrapping, wide flowchart layout |
| `tests/search-priority.test.js` | Search priority and result ordering |
| `tests/import-ids.test.js` | Imported book ID uniqueness and bookmark remapping |
| `tests/shelves.test.js` | Shelf grouping behavior |

These are focused Node.js tests. They do not replace browser testing of IndexedDB, rendering, print output, PWA install/offline behavior, or real device layouts.
