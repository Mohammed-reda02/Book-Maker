# Non-Negotiable Invariants

These rules protect user books and existing behavior. Review them before changing storage, import/export, backup, reading, text rendering, or the service worker.

## 1. Book data and identity

- The runtime source of truth is the current model and validator in `data.js`, not the draft example in `DATA_MODEL.md`.
- Keep book, chapter, and block IDs stable whenever content is edited, moved, reordered, or normalized. IDs are used by bookmarks, reading positions, undo, and navigation.
- Rebuild imported/untrusted data from known accepted fields through `parseProject()`; do not trust arbitrary object properties.
- Keep project-file envelope compatibility (`app: "book-maker"`, `version: 1`) unless a deliberate, tested migration/versioning plan is approved.
- Preserve existing content. Do not silently drop unsupported content, image sources, marks, metadata, or legacy diagram structures during normalization.
- Chapter status is descriptive progress, not a lock on editing.

## 2. IndexedDB and migration

- Active library storage is `book-maker-v2` / `kv` / `library`.
- The legacy `book-maker` database and legacy localStorage keys are read-only migration sources.
- Never write to, clear, or delete the legacy database as part of normal operation.
- Preserve the stored revision check in the same read/write transaction as the library write.
- A revision mismatch must lock the current tab and surface a conflict; do not silently use last-write-wins.
- If the active database cannot be read/opened safely, do not initialize a destructive replacement over unknown data.
- Small UI preferences and session state may use localStorage; book content belongs in IndexedDB.

## 3. Import, export, and restore

- Ordinary project import is additive: it adds validated books and never replaces the current library.
- Reject malformed project files and unsupported data rather than partially importing a silently truncated book.
- Preserve the project size limits and input limits unless the limits are intentionally changed and tested.
- Project export and import must round-trip through the same canonical serializer/validator contract.
- Backup files have a separate envelope (`app: "book-maker-backup"`, `version: 1`) and SHA-256 checksums. Do not confuse them with ordinary project JSON.
- Keep up to five internal snapshots per book and avoid duplicate consecutive snapshots with the same digest.
- Before restore, capture the current library as a safety snapshot; validate the selected books and verify backup checksums before replacing anything.
- Restore must retain the revision/conflict check. Do not claim restore succeeded until the IndexedDB transaction completes.
- External linked-file updates are optional and permission-dependent; never assume the browser grants persistent file access.

## 4. Reader and pagination

- The book/chapter/block model remains canonical; rendered paper pages are derived output.
- Page numbers and page maps are temporary results of the current pagination settings, not permanent IDs or saved chapter fields.
- Reading-position anchors rely on stable chapter/block IDs; keep a safe scroll fallback.
- Pagination changes must preserve content order and avoid dropping content when a block is split or moved to a new sheet.
- Print CSS must isolate printed sheets from the app shell.

## 5. RTL, multilingual content, and typography

- Arabic, German, English, and mixed-script content must remain readable in the same book.
- Do not force the entire document into one direction when a block or inline segment needs a different direction.
- Preserve punctuation, list markers, numbers, and inline Latin terms in Arabic paragraphs.
- Follow current typography rules in `design.md`: ordinary Arabic uses the system font, highlighted Arabic uses Cairo; ordinary English uses Inter, highlighted English uses ADLaM Display.
- Important-term highlighting is direct text highlighting, not rounded chips/pills. Existing and new books must use the same presentation behavior without rewriting book content.
- Test both light/dark themes and narrow/wide layouts when changing shared text or CSS rules.
- Flowchart labels are 15px at a 400px phone viewport, grow gently through tablet and laptop widths, and cap at 17px; measure and wrap every node using the same active size.
- Flowcharts and mind maps are full-width illustration blocks in every book view: multi-column layouts must give them the full containing content width, and their SVG geometry must reflow from that container width.
- For vertical flowcharts, reserve at least three columns on phones and at least four on tablets/laptops whenever a rank has enough siblings; allow more columns when natural label widths leave room. Keep the singleton-rank exception: one node gets its natural width and a one-line label whenever it fits the viewport. Multiple-node ranks wrap labels at spaces only and never split words; connectors must still route around unrelated nodes.
- Flowchart ranks may use multiple visual rows, but every parent/child connector must be routed through clear corridors around unrelated nodes; no rectangle may cover or interrupt an edge.

## 6. PWA and privacy

- The service worker caches the application shell/assets only; it must not cache the user's private library as an application data store.
- Preserve network-first navigation with offline fallback and the safe worker activation/reload flow.
- Do not add telemetry, remote analytics, cloud sync, authentication, paid APIs, or remote OCR without explicit approval.
- The application must continue to support local-first operation and avoid making a network connection a requirement for core book editing/reading.

## 7. Change discipline

- Inspect before editing; reuse existing helpers and conventions.
- Avoid unrelated refactors and accumulated CSS overrides.
- Update `sw.js` when adding/removing shell assets.
- Update tests and the docs that describe changed behavior.
- Report browser/device checks separately from Node tests; never imply an unrun check passed.
