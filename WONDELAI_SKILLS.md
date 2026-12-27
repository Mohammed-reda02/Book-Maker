# Wondel.ai Skills — Book Maker Adoption Guide

**Upstream:** [wondelai/skills](https://github.com/wondelai/skills)  
**License:** MIT (upstream repository).  
**Purpose:** A curated selection of external methods to use alongside this repository's existing `SKILL.md`, `design.md`, product decisions, and `MOTION_AND_LOADING.md`.

These methods are conditional references—not a mandate to run every framework on every change. Book Maker's approved local-first PWA architecture, user-owned data, privacy, free-only requirement, and explicit approvals always take precedence.

## Product discovery and experience

| Skill | Use when |
|---|---|
| [jobs-to-be-done](https://github.com/wondelai/skills/tree/main/jobs-to-be-done) | Clarifying what job users need the book-making and note-organizing workflow to accomplish. |
| [lean-ux](https://github.com/wondelai/skills/tree/main/lean-ux) | Testing uncertain editor, reader, import, and organization ideas with small experiments. |
| [ux-heuristics](https://github.com/wondelai/skills/tree/main/ux-heuristics) | Auditing navigation, editing flows, feedback, discoverability, and error prevention. |
| [design-everyday-things](https://github.com/wondelai/skills/tree/main/design-everyday-things) | Making editor controls, book structure, import/restore, and reader interactions understandable. |

## Visual design and content presentation

| Skill | Use when |
|---|---|
| [refactoring-ui](https://github.com/wondelai/skills/tree/main/refactoring-ui) | Improving hierarchy, spacing, surfaces, color, and visual consistency without replacing `design.md`. |
| [web-typography](https://github.com/wondelai/skills/tree/main/web-typography) | Choosing and tuning fonts, line length, line height, multilingual text, and readable Arabic/German/English layouts. |
| [microinteractions](https://github.com/wondelai/skills/tree/main/microinteractions) | Designing autosave feedback, toggles, import progress, validation, undo, and loading states. |

## Engineering quality and architecture

| Skill | Use when |
|---|---|
| [clean-code](https://github.com/wondelai/skills/tree/main/clean-code) | Reviewing naming, clarity, error handling, and maintainability. |
| [refactoring-patterns](https://github.com/wondelai/skills/tree/main/refactoring-patterns) | Restructuring existing code in small behavior-preserving steps. |
| [software-design-philosophy](https://github.com/wondelai/skills/tree/main/software-design-philosophy) | Evaluating complexity and deciding whether an abstraction or module is justified. |
| [pragmatic-programmer](https://github.com/wondelai/skills/tree/main/pragmatic-programmer) | Reviewing technical trade-offs, browser constraints, portability, and vendor lock-in. |
| [working-with-legacy-code](https://github.com/wondelai/skills/tree/main/working-with-legacy-code) | Safely changing code that lacks tests or has unclear behavior. |
| [clean-architecture](https://github.com/wondelai/skills/tree/main/clean-architecture) | Separating book/domain rules from UI and browser persistence when complexity warrants it. |
| [release-it](https://github.com/wondelai/skills/tree/main/release-it) | Reviewing offline behavior, recovery, failure handling, import/export, and backup safety. |
| [high-perf-browser](https://github.com/wondelai/skills/tree/main/high-perf-browser) | Improving startup, rendering, IndexedDB access, asset loading, and Service Worker behavior. |
| [technical-documentation](https://github.com/wondelai/skills/tree/main/technical-documentation) | Writing or auditing product, architecture, data-model, and user-facing technical documentation. |
| [harness-audit](https://github.com/wondelai/skills/tree/main/harness-audit) | Reviewing the repository's AI-agent instructions and verification workflow. |

## Guided workflows (use selectively)

- [improve-app](https://github.com/wondelai/skills/tree/main/improve-app): structured review of product experience and usability.
- [improve-code-quality](https://github.com/wondelai/skills/tree/main/improve-code-quality): staged code-quality improvement.
- [remove-technical-debt](https://github.com/wondelai/skills/tree/main/remove-technical-debt): incremental, regression-conscious cleanup.
- [architecture-optimization](https://github.com/wondelai/skills/tree/main/architecture-optimization): use only when profiling or evidence identifies a real bottleneck.
- [hillclimb](https://github.com/wondelai/skills/tree/main/hillclimb): score high-impact deliverables and improve the largest evidence-backed gap; not for trivial edits.

## Adoption rules

1. Start with only the relevant skill; do not load or apply the whole library by default.
2. When source access is available, read the selected upstream `SKILL.md` and relevant references before applying detailed methods. If unavailable, state that limitation; do not claim the full upstream skill was loaded.
3. Treat frameworks as advisory. They do not authorize new features, a rewrite, or scope expansion.
4. Preserve the approved local-first PWA architecture: HTML/CSS/JavaScript, IndexedDB, Service Worker, and user-controlled project-file import/export.
5. Never introduce a backend, cloud sync, mandatory accounts, telemetry, remote OCR, or external data processing unless the user explicitly approves an architecture change.
6. Do not introduce paid services, paid dependencies, recurring costs, or unnecessary packages. Check native browser capabilities and existing dependencies first.
7. Evaluate all editor and reader recommendations against Arabic RTL, English/German LTR, mixed-direction text, accessibility, offline use, and actual mobile constraints.
8. Keep existing `I Have ADHD`, `Ponytail`, `Senior Code Engineering`, Unslop, and Motion & Loading rules active. This guide supplements them; it does not replace them.
9. Do not force distributed-system patterns (servers, queues, caches, service fleets) into this local-first app. Use those concepts only when a concrete browser-side need justifies them.

## Conflict resolution

Priority order: explicit user requirements and approvals → approved Book Maker product, privacy, and architecture decisions → existing `SKILL.md` and `design.md` → relevant Wondel.ai method → personal preference. Adapt or reject any external recommendation that conflicts with the product's actual needs.
