# Data Flow and Persistence

> Runtime behavior verified against `V3-Development` at commit `70ae74b42e817ae479802a35d0041150b7c24bc7`. This file documents the current implementation, not every planned product capability.

## 1. Startup and library loading

1. `DOMContentLoaded` calls `boot()` in `app-core.js`.
2. `boot()` calls `loadLibrary()`.
3. `loadLibrary()` opens IndexedDB database `book-maker-v2`, store `kv`, and reads key `library`.
4. If a valid active record exists, the app validates its books through `parseProject()`. If normalized data differs from the stored data, the app schedules a save of the normalized result.
5. If there is no active record and migration has not been marked complete, the app tries to read the legacy database `book-maker`; if unavailable, it checks the legacy localStorage keys listed in `data.js`.
6. Legacy data is normalized through the same project validator and written into the new database. The legacy source is not modified.
7. If no legacy library is found, sample books are initialized and a backup-restore offer is made available.
8. The saved session is restored when its referenced book and view still exist; then the app renders and registers the service worker where supported.

If the active database cannot be opened, saving is locked/disabled rather than overwriting data the app cannot safely read.

## 2. Normal edits and persistence

- Editing operations update the in-memory `books` model.
- `touch()` marks the library dirty, updates the current book's update timestamp while editing the editor/cover, and schedules a debounced save (400 ms).
- `save()` clones the current library and opens one IndexedDB read/write transaction.
- Within that transaction it reads the existing library revision. It writes the new record only when the revision matches the revision last read by this tab.
- On success, the revision increments and save status becomes saved once no newer edits remain.
- If the revision differs, the app enters a locked conflict state and asks the user to reload instead of silently overwriting another tab's changes.
- Save failures surface an error state and message; the UI does not report a successful save.

Undo snapshots are held in memory and are separate from durable IndexedDB persistence.

## 3. Project import and export

### Import

1. The user selects a JSON project file.
2. The file-size limit is checked (`MAX_PROJECT`, currently 50 MB).
3. `parseProject()` parses and rebuilds accepted objects from known fields; invalid structure, unsupported types, malformed values, or invalid image data are rejected.
4. A queued backup snapshot of the current library is requested before import.
5. The import flow adds the imported books to the existing in-memory library; it does not replace the library. Before insertion, book/chapter/block IDs are checked against the existing library; if any ID collides, the imported copy receives new IDs and its bookmark references are remapped, while non-colliding IDs are preserved.
6. Undo is snapshotted, the library is marked dirty, and the library view is shown.

Ordinary project import must remain additive.

### Export

- `projectJson()` serializes the selected books into the project envelope.
- `exportBooks()` checks the same 50 MB project-size limit before generating a downloadable JSON file.
- The export dialog lets the user choose one or more books.

### Pasted text / Markdown / JSON content

- The editor import dialog accepts pasted text or files with supported text/Markdown/JSON extensions and a 5 MB input-file limit.
- JSON content must have a non-empty `content` array; accepted block types are checked before preview.
- Plain text/Markdown is converted into content blocks by local formatting rules; the preview must be accepted before insertion.
- Adding content targets an existing chapter or a new chapter and does not call an external AI/API.

## 4. Backup snapshots and restore

The backup subsystem is in `app-backup.js`.

### Internal history

- Every successful library save triggers `bmBackupOnSaved()`.
- The backup layer clones and validates each book, serializes it, and computes a SHA-256 digest using Web Crypto.
- A snapshot is appended only when its digest differs from the most recent snapshot for that book.
- The history retains up to five snapshots per book in the active IndexedDB database.
- This is save-driven snapshotting, not a weekly scheduler.

### External backup file

- The portable file is JSON with envelope `app: "book-maker-backup"`, `version: 1`, and a snapshots array; the UI uses the `.bak` extension.
- Export verifies every stored snapshot checksum before creating the file.
- A user can choose a file using the File System Access API where supported, or download a backup file otherwise.
- A retained file handle may be updated after saves only when browser support and read/write permission are available. On browsers without that support/permission, the user must download or update the file manually.
- The external backup is independent of the active library record.

### Restore

1. The selected backup file is size-checked and parsed.
2. Every snapshot is validated through the project validator and its SHA-256 checksum is recomputed.
3. Valid snapshots are grouped by book; the user selects a snapshot version for each book.
4. Before replacement, the current library is captured into internal backup history.
5. The selected books are validated as a complete library.
6. The restore transaction checks the current library revision again before writing the replacement library.
7. Only after the transaction succeeds does the in-memory library update and the UI report success.

Restore is destructive and must retain the safety snapshot, validation, and revision guard.

## 5. Reader, print, and page mapping

- Flow reading renders the selected chapter from the canonical book/chapter/block model.
- The reading position is stored per book in localStorage and anchored by chapter ID, block ID, offset, and a scroll fallback.
- Paper pagination is computed from the current book, page size, orientation, columns, and font settings.
- The page map is built from the generated sheet DOM and is temporary; it supports contents-page numbers and navigation but is not stored as canonical book data.
- Print output is generated as HTML sheets and handed to the browser print dialog. PDF saving depends on the browser/OS print destination.

## 6. Share links

- Sharing serializes one book and encodes it into a URL fragment payload.
- Opening a share link decodes and validates the payload before showing the shared-book flow.
- A recipient can add the shared book to their own local library; no account or cloud library is required.
- Large books may exceed the supported link size; the UI directs the user to export a project file instead.

## 7. Offline and update flow

- `sw.js` caches the app shell and static assets; book records remain in IndexedDB.
- Page navigation is network-first and falls back to cached HTML when offline.
- Same-origin assets are returned from cache when present while a network refresh updates the cache.
- The app checks for service-worker updates on startup, periodically, when the connection returns, and when the document becomes visible.
- Worker activation and page reload are delayed while unsaved changes or active user interaction make a reload unsafe.
