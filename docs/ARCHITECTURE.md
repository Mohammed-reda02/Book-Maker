# Active Application Architecture

> Verified against `V3-Development` at commit `70ae74b42e817ae479802a35d0041150b7c24bc7`. This describes the code that is loaded by the current root entry point, not the full future architecture described in planning documents.

## 1. Runtime entry point and loading order

The active application entry point is the root `index.html`. It defines the persistent page shell (side drawer, scrim, header, navigation, project-file input, main view, print host, dialog, and toast) and loads stylesheets and scripts directly. There is no bundler or framework bootstrap in this branch.

Stylesheets load in this order:

1. `styles-base.css` — global tokens, base layout, shared controls, and common content styling.
2. `styles-editor.css` — editor, content blocks, diagrams/mindmaps, and cover designer.
3. `styles-reader.css` — reader, contents, pagination, paper sheets, and print rules.

Scripts load in this order; preserve it because later files use globals and helpers defined earlier:

1. `data.js` — translations, palettes, icons, model constructors, validation, IndexedDB primitives, and storage constants.
2. `app-core.js` — DOM helpers, application state, preferences, save/load, migration, navigation/rendering, session restore, and service-worker update handling.
3. `app-library.js` — library tiles, books, shelves/categories, book actions, and search.
4. `app-editor.js` — rich-text/block rendering, content sections, diagrams and mindmap editing, block/chapter editing, and cover studio.
5. `app-reader.js` — reader settings, bookmarks, reading position, contents, page layout, pagination, and print-sheet rendering.
6. `app-io.js` — project export/import, pasted text/Markdown/JSON parsing, print entry point, and share-link encode/decode.
7. `app-backup.js` — internal snapshots, portable backup files, validation, restore, and linked-file synchronization.

The application uses ordinary browser JavaScript and DOM APIs. There is no active package/build manifest at the repository root; do not assume a framework, module loader, or npm scripts exist.

## 2. State and shared runtime

The app is composed of classic scripts sharing top-level declarations rather than ES modules. The core file owns global navigation and editing state, including the current book/chapter/view, library, dirty/saving/locked flags, database handle, and render flow. Other files extend shared view/action registries and call helpers established by earlier scripts.

Important implications:

- A script-order change can create runtime reference errors even if each file parses independently.
- Avoid moving functions or state into modules without an explicit migration plan.
- Keep DOM rendering and event wiring consistent with the existing `h()`, `btn()`, selector, and `render()` helpers.
- Use the existing preference helper for small per-device settings; book content belongs in IndexedDB.

## 3. Current runtime model

The current implementation model is simpler than the conceptual draft in `DATA_MODEL.md`:

- A library is an array of books.
- A book has an `id`, `cover`, and `chapters`.
- A chapter has an `id`, `title`, `blocks`, `status`, and `cols`.
- A block has an `id`, `type`, `text`, and `src`, with supported optional properties such as heading level and colour.
- A book may also contain metadata used by current features, such as marks, tags, update time, and table-of-contents preference.

The canonical implementation and accepted project-file shape are defined by constructors and `parseProject()` in `data.js`. Do not treat the normalized conceptual schema in `DATA_MODEL.md` as the current serialized format.

## 4. Storage boundary

`data.js` defines the IndexedDB database and low-level open/read helpers. `app-core.js` owns library loading, migration, debounced writes, revision checks, and save status. `app-backup.js` stores backup history and an optional File System Access handle in the same local database.

Current database identifiers:

- Active database: `book-maker-v2`
- Object store: `kv`
- Library record key: `library`
- Legacy database read during migration: `book-maker`
- Legacy localStorage keys are listed in `LEGACY_LS` in `data.js`.

The old database is migration input only; the current app explicitly avoids writing to or deleting it.

## 5. Rendering and styling boundaries

| Area | Main implementation |
|---|---|
| Shared shell, themes, preferences, navigation, status, render loop | `app-core.js`, `styles-base.css` |
| Library, categories/shelves, search | `app-library.js`, `styles-base.css` |
| Content blocks, inline formatting, diagrams/mindmaps, editor, cover studio | `app-editor.js`, `styles-editor.css` |
| Flow reader, contents, paper pagination, print sheets | `app-reader.js`, `styles-reader.css` |
| Import/export/share and print handoff | `app-io.js` |
| Backup snapshots and restore UI/logic | `app-backup.js` |

Reader pagination is a derived view of the book content. It builds temporary page maps for the current layout; page numbers are not the canonical identity of chapters or blocks.

## 6. Service worker and PWA shell

- `manifest.webmanifest` describes install metadata.
- `sw.js` caches the app shell and static assets. Its cache name is versioned.
- Book content is stored in IndexedDB, not in the service-worker cache.
- Navigations are network-first with cached fallback; same-origin app assets use cache-first with a background network refresh.
- `app-core.js` checks for worker updates and delays activation/reload while the user has unsaved or active editing work, an open dialog, a search, or a focused form control.
- The service worker is registered only in an HTTP(S)-like context where the browser supports it.

When changing root shell assets, update the service-worker asset list and review the cache-version/update flow in the same change.

## 7. Directories that are not active runtime modules

At the verified commit, the following paths are placeholders or planning areas rather than modules loaded by `index.html`:

- `app/` and its subdirectories (including editor/designer/importer/exporter/OCR/projects): tracked `.gitkeep` placeholders.
- `core/` and its database/security/storage/telemetry subdirectories: tracked `.gitkeep` placeholders.
- `dashboard/`: contains a planning README and placeholder subdirectories; it is not loaded by the active app.
- `prototype/index.html`: a separate prototype artifact, not the active root entry point. The `prototype/fonts/` assets are referenced by the active root app.

Do not implement a feature in one of these directories unless the task explicitly includes an architectural migration and the entry/loading strategy is updated accordingly.

## 8. Related references

- `AGENTS.md` — rules for AI contributors.
- `SKILL.md` — engineering and UI workflow.
- `DATA_MODEL.md` — conceptual draft; not the runtime schema.
- `PRODUCT_VISION_V2.md` and `PRODUCT_DECISIONS.md` — product direction and decisions.
- `design.md` and `MOTION_AND_LOADING.md` — UI and motion guidance.
