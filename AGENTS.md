# Book Maker — AI Contributor Instructions

These instructions apply to every AI agent and automated coding assistant working in this repository.

## 1. Start here

Read these files before making a meaningful change:

1. `SKILL.md` — required engineering, communication, and UI workflow.
2. `docs/ARCHITECTURE.md` — the active application structure and script responsibilities.
3. `docs/DATA-FLOW.md` — persistence, import/export, backup, and offline flows.
4. `docs/FEATURE-MAP.md` — feature-to-file lookup.
5. `docs/INVARIANTS.md` — behavior and data-integrity rules that must not regress.
6. `PRODUCT_VISION_V2.md`, `PRODUCT_DECISIONS.md`, `design.md`, and `MOTION_AND_LOADING.md` when the task touches product scope or UI.

Use `WONDELAI_SKILLS.md` and the relevant project-local skill when the task calls for them. For UI craft work, read `.agents/skills/unslop/SKILL.md` and only the relevant references.

## 2. Source-of-truth rules

- The checked-out branch's code is the authority for what is currently implemented. Documentation describes intent or explains behavior; it does not prove that a feature exists.
- `PRODUCT_VISION_V2.md` and approved entries in `PRODUCT_DECISIONS.md` define product direction. Do not silently replace an approved decision.
- `DATA_MODEL.md` is explicitly a draft conceptual model. The runtime model in `data.js` and the validator are the current implementation contract.
- `design.md` describes approved visual direction, while actual CSS and rendered UI determine current implementation.
- If documentation and code disagree, report the exact discrepancy. Do not conceal it by writing a speculative implementation.
- Update relevant documentation in the same change when behavior or architecture changes.

## 3. Active application entry points

- The active app is the root-level `index.html`.
- It loads root-level JavaScript files in a specific order. See `docs/ARCHITECTURE.md`; preserve that dependency order.
- The `prototype/` directory contains a separate historical/prototype page and bundled font assets. It is not the active entry point.
- Directories such as `app/`, `core/`, and `dashboard/` must not be treated as active modules merely because their names suggest an architecture. Check their tracked contents first; placeholder directories are not runtime code.

## 4. Non-negotiable engineering constraints

- Preserve the local-first, free-only Web App/PWA direction. Do not add paid services, subscriptions, telemetry, authentication, remote storage, or cloud processing without explicit product approval.
- Do not send book content or user files to an external service unless the user explicitly approves that exact data flow.
- Preserve existing books and backward compatibility. Never change the project schema, IDs, storage keys, migration behavior, or backup format casually.
- Treat imports and backups as untrusted input. Reuse the existing validators; never bypass validation for convenience.
- Never replace the current library during ordinary project import. The current project import flow adds books.
- Restore operations are destructive: preserve the safety snapshot, validate the complete selection, and use the existing revision/conflict guard.
- Do not delete or write to the legacy database. The legacy library is read-only migration input.
- Preserve optimistic revision checks and locked/error states around IndexedDB writes.
- Keep service-worker cache entries in sync with the active shell. Do not cache private book data in the service worker.
- Keep Arabic, German, English, mixed-script content, RTL/LTR behavior, keyboard access, and responsive layouts regression-sensitive.
- Avoid duplicate helpers, CSS override piles, unnecessary dependencies, build tooling, and speculative abstractions. Follow Ponytail in `SKILL.md`.

## 5. Required workflow

1. Confirm the current branch and working-tree state before repository writes.
2. Read the relevant code and existing tests before editing.
3. State the scope, affected files, invariants, and risks.
4. Make the smallest coherent change; do not reformat unrelated files.
5. Add or update focused tests where practical.
6. Run the relevant existing tests. The repository currently has no `package.json`; do not invent an npm workflow.
7. Inspect the final diff and check that documentation matches the implementation.
8. Report exactly what changed, what commands passed, what was not tested, and any remaining risk.

## 6. Test commands

Run the existing Node.js tests individually or as a batch:

```sh
for f in tests/*.test.js; do node "$f" || exit 1; done
```

These are focused source-level tests, not a full browser, accessibility, PWA-installation, or cross-device test suite. Do not claim those broader checks passed unless they were actually performed.

## 7. Git and release safety

- Work only on the branch explicitly requested by the user.
- Do not modify `main` or another protected/release branch without explicit permission.
- Do not merge, open a PR, or deploy unless the user has authorized that action.
- Do not force-push or rewrite history.
- Keep commits focused and use descriptive messages.
- If the requested branch differs from the current branch, stop and confirm the intended target before writing.

## 8. Completion report

Use concise Egyptian Arabic unless the user requests another language. Include:
- target branch and commit(s);
- files changed;
- tests actually run and their results;
- anything not verified;
- confirmation that no deployment or unrelated branch change occurred.
