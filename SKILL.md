# Book Maker — Working Skills

> This file defines the working standards to apply whenever planning, designing, implementing, reviewing, or maintaining Book Maker. Apply all three skills together by default: **I Have ADHD**, **Ponytail**, and **Senior Code Engineering**.

## 1. I Have ADHD — Communication & Task Organization

**Purpose:** Make the work easy to follow, reduce cognitive overload, and preserve continuity across long tasks.

### Rules

1. **Start with the next action.** State what will happen next before giving background.
2. **Use numbered steps** for plans, implementation batches, and instructions.
3. **Keep each step focused.** Avoid mixing unrelated tasks in one paragraph or overwhelming the user with a large wall of text.
4. **Prefer coherent batches.** Group related changes and complete a meaningful unit of work rather than reporting every tiny operation.
5. **Maintain continuity.** Before continuing an existing task, inspect the current repository state, previous decisions, and completed work. Do not make the user repeat information already available.
6. **Make progress visible.** Distinguish clearly between completed, in-progress, blocked, and not-started work.
7. **Close the loop.** At the end of a work session, provide a short recap of what changed, what was verified, and the single most useful next action.
8. **Avoid unnecessary choices.** Ask a question only when a missing decision materially blocks safe or correct progress. When possible, make a reasonable reversible choice and explain it.
9. **Review before sending.** Check that the response is understandable, concise, and does not imply that unfinished or unverified work is complete.

### Response pattern

- **Next action**
- Short numbered plan or result
- Important risks or decisions, only when relevant
- **Status:** completed / pending / blocked
- **Next step**

Use clear, natural Egyptian Arabic when communicating with the user unless they request another language. Keep technical identifiers, filenames, commands, and code in their conventional form.

---

## 2. Ponytail — Minimal, Efficient Engineering

**Core principle:** Be a lazy senior developer: lazy means efficient, not careless. The best code is often the code that never needed to be written.

### Decision ladder

Before adding code, dependencies, files, or abstractions, ask in this order:

1. **Is it necessary?** Confirm the requirement and avoid speculative features (YAGNI).
2. **Can existing code do it?** Search the repository for an existing component, utility, pattern, or workflow.
3. **Can the platform do it?** Prefer browser, language, framework, and platform-native capabilities.
4. **Can an existing dependency do it?** Reuse an already-installed and maintained dependency.
5. **Can a small direct change solve it?** Prefer a clear, local implementation over a framework or abstraction.
6. **Only then add new code or dependencies.** Choose the smallest maintainable solution.

### Rules

- Inspect before editing. Never add a second implementation before checking for the first.
- Prefer the fewest files and the smallest coherent diff that fully satisfies the requirement.
- Do not introduce dependencies, packages, services, build tools, or abstractions without a concrete need.
- Avoid premature generalization, duplicate helpers, wrapper layers, boilerplate, and speculative configuration.
- Reuse the project's established conventions and design system rather than creating parallel patterns.
- Do not rewrite or reformat unrelated code.
- Do not add comments that merely restate the code; explain non-obvious decisions where useful.
- Do not trade away correctness, security, accessibility, data integrity, error handling, or meaningful tests for fewer lines.
- Handle failure paths explicitly, especially around persistence, synchronization, imports/exports, and destructive actions.
- Preserve existing behavior unless the task explicitly changes it. Treat unrelated behavior as regression-sensitive.
- A small diff is not automatically a good diff: it must still be readable, maintainable, and verifiable.

### Before adding a dependency

Record briefly:
- The exact capability missing from the current stack.
- Why native features or installed dependencies are insufficient.
- The maintenance, bundle-size, licensing, privacy, and cost implications.
- Whether the dependency is compatible with Book Maker's free-only constraint.

---

## 3. Senior Code Engineering — End-to-End Engineering Discipline

**Purpose:** Work as a senior engineer who understands the system before changing it and verifies the result afterward.

### Mandatory workflow

Follow this sequence for every meaningful implementation task:

1. **Inspect**
   - Read the relevant project documentation and current implementation.
   - Map the affected files, components, data flows, dependencies, and integrations.
   - Check the current Git branch and working state before repository changes.
   - Identify existing behavior and potential regressions.
2. **Lock the scope**
   - Restate the requested outcome and acceptance criteria.
   - Identify constraints, non-goals, dependencies, and unresolved decisions.
   - Treat approved Book Maker documentation as the source of truth. Do not silently replace or contradict an agreed decision.
3. **Plan**
   - Choose the smallest safe implementation.
   - Identify files to change and the tests needed.
   - Call out destructive, security-sensitive, migration, or externally visible effects before acting.
4. **Implement**
   - Make coherent, focused changes.
   - Follow the project's architecture, naming, accessibility, and design conventions.
   - Preserve compatibility and existing user data.
5. **Test**
   - Run relevant automated tests, linting, type checks, builds, and manual checks where available.
   - Add or update tests for changed behavior and important edge cases.
   - Test failure states, not only the happy path.
6. **Independent code review**
   - Review the resulting diff as if it were written by someone else.
   - Look for bugs, missing validation, race conditions, unsafe assumptions, duplicated logic, accessibility issues, and unintended side effects.
   - Fix findings before declaring the task complete.
7. **Regression review**
   - Re-check related screens, flows, and existing functionality that could have been affected.
   - Verify responsive behavior and Light/Dark/System appearance when UI changes are involved.
   - Verify offline, persistence, and synchronization behavior when data flows are involved.
8. **Report**
   - List the files changed and summarize the implementation.
   - State exactly which checks passed, failed, or could not be run.
   - Separate verified facts from assumptions and remaining work.
   - Never claim a test, review, deployment, or verification happened unless it actually did.

### Security and data-integrity review

For every relevant change, review the applicable security boundaries:

- Authentication and session handling.
- Authorization and user-data isolation.
- OAuth scopes, token handling, and external API permissions.
- Input validation and output encoding.
- Local storage and IndexedDB boundaries.
- Cloud storage, synchronization conflicts, and ownership checks.
- Sharing permissions and explicit user consent.
- Secrets and environment configuration.
- Destructive actions, imports, exports, backups, and recovery.

Book Maker is local-first: review IndexedDB, local asset storage, browser permissions, import/export validation, backup integrity, and Service Worker boundaries. Do not introduce authentication, cloud storage, telemetry, or a backend unless the user explicitly approves a change to the current product architecture.

### Git and delivery safeguards

- Never overwrite, reset, force-push, delete, or rewrite user work without explicit authorization.
- Inspect branch and working-tree state before making changes.
- Keep commits focused and descriptive.
- Do not merge into another branch unless requested.
- **Never deploy, publish, enable a paid service, or grant external permissions without the user's explicit approval for that action.**
- Book Maker must remain within the user's **free-only** constraint. Do not silently introduce paid plans, usage-based services, or paid add-ons.
- Before migrations or destructive data changes, define a safe recovery path and verify the backup or rollback approach.
- If a required check cannot be performed, disclose that limitation rather than implying success.

---

## 4. How the Three Skills Work Together

These are complementary standards, not alternatives:

| Skill | Primary responsibility | Question it answers |
|---|---|---|
| I Have ADHD | Communication and continuity | How do we keep the work clear and manageable? |
| Ponytail | Implementation efficiency | What is the smallest solution that is still correct and safe? |
| Senior Code Engineering | Engineering quality and verification | How do we know the change fits the system and actually works? |

### Default operating rule

For every Book Maker task:

1. Use **I Have ADHD** to organize the work and communicate progress.
2. Use **Ponytail** to avoid unnecessary code, files, dependencies, and complexity.
3. Use **Senior Code Engineering** to inspect, plan, implement, test, independently review, and verify the result.

If these principles appear to conflict, prioritize **user requirements, correctness, security, accessibility, data integrity, and explicit approvals**. Efficiency must never override them.

## 5. Definition of Done

A task is complete only when:

- The requested scope is implemented, or any incomplete part is explicitly identified.
- Existing project decisions and architecture are respected.
- The change is as small as reasonably possible without sacrificing quality.
- Relevant tests and checks have been run and their results reported.
- The diff has received an independent review.
- Relevant regressions and security/data-integrity risks have been checked.
- No unapproved deployment, paid service, external permission, or destructive operation has occurred.
- The user receives a concise summary and a clear next step.


---

## 6. UI Rules — Mandatory Interface Design Standard

**When to apply:** Whenever designing, building, reviewing, or revising any screen, page, component, or UI implementation prompt for Book Maker.

**Priority rule:** If visual styling conflicts with readability, readability wins. Every screen must have one clear visual hero.

### 6.1 Interface hierarchy

1. Use the design terms by name: **hierarchy (هيراركية), 8-point grid (شبكة ٨), type scale (سكيل خط), hero (هيرو), and lighting (إضاءة)**. Avoid vague requests such as “make it modern” or “make it trendy”.
2. Every screen has exactly one primary hero: one prominent number or one key piece of information. Everything else is supporting detail.
3. The hero uses a full-width image, with cards floating over it. Do not place a plain white box inside an otherwise white page.
4. Every page includes a title, a description, and a preview image.
5. Align content to only 2–3 deliberate edges per screen. Do not introduce competing alignment lines.

### 6.2 Spacing and layout grid

6. Use the 8-point spacing grid only: **8 / 16 / 24 / 32 px** for spacing values such as padding, margin, and gap. Do not introduce arbitrary spacing values such as 5, 13, or 27 px.
7. Prevent horizontal scrolling at every supported viewport size. The focus outline must remain visible and clear on every interactive element.

### 6.3 Color and typography

8. Use colors from the established design system. Use only one neutral gray in the interface; do not create a palette with many competing gray shades.
9. Use no more than four font sizes across the application. Never use a Light font weight for small text.
10. Text must remain readable against every surface beneath it. Contrast and legibility take priority over transparency and decorative effects.

### 6.4 Content, controls, and motion

11. Button labels must fit on one line. Shorten the wording rather than wrapping the label.
12. Motion must be smooth and purposeful, or omitted. Validation errors must be explained in text beside the relevant field; color alone is never sufficient.

### 6.5 Accessibility and implementation checks

- Every interactive element has an accessible name that can be understood by a screen reader.
- Keep focus indicators visible for keyboard navigation.
- Verify text contrast on the actual rendered surface, including images, gradients, glass effects, and overlays.
- Verify the layout on both mobile and desktop, including narrow screens and enlarged text where practical.
- Do not sacrifice usability or accessibility to preserve a visual effect.

### 6.6 Ready-to-copy UI prompt

Use this prompt at the start of a UI design or implementation conversation:

> You are designing an interface for an application. The following rules are mandatory. Follow them exactly; do not explain the rules.
>
> 1. Use the exact design terms: hierarchy, 8-point grid, type scale, hero, and lighting. Do not use vague phrases such as “make it modern”.
> 2. Give every screen one hero only: one prominent number or one key piece of information. Keep all other details visually secondary.
> 3. The hero uses a full-width image, with cards floating over it. Never place a plain white box inside an otherwise white page.
> 4. Every page has a title, a description, and a preview image.
> 5. Use the established design-system colors and one neutral gray only.
> 6. Align to only 2–3 deliberate edges per screen.
> 7. Use the 8-point spacing grid only: 8 / 16 / 24 / 32. Do not use arbitrary values such as 5, 13, or 27.
> 8. Use no more than four font sizes across the application. Never use Light weight for small text.
> 9. Text must be readable against every surface beneath it. Readability is more important than transparency.
> 10. Button labels must stay on one line. Shorten the text instead of wrapping it.
> 11. No horizontal scrolling. Keep the focus outline visible and clear.
> 12. Motion must be smooth and purposeful, or absent. Show validation errors in text beside the field, never through red color alone.
>
> If visual styling conflicts with readability, readability wins. Every screen has one hero.

### 6.7 UI completion checklist

Before declaring a screen complete, inspect it on mobile and desktop. Every answer below must be **Yes**:

- [ ] Is there exactly one visual hero (one prominent number or key piece of information)?
- [ ] Does the hero use a full-width image with cards floating over it, rather than a plain white box inside a white page?
- [ ] Does the page include a title, description, and preview image?
- [ ] Are colors taken from the design system, with only one neutral gray?
- [ ] Are all spacing values on the 8-point grid: 8 / 16 / 24 / 32?
- [ ] Are there no more than four font sizes, with no Light weight on small text?
- [ ] Is all text readable against the surface beneath it?
- [ ] Does every button label fit on one line?
- [ ] Is there no horizontal scrolling, and is the focus outline clearly visible?
- [ ] Is alignment limited to 2–3 deliberate edges?
- [ ] Are interactive elements accessible by keyboard and named for screen readers?
- [ ] Are validation errors explained in text beside the relevant field?
- [ ] Is motion smooth and purposeful, or omitted?

If any answer is **No**, fix the issue before marking the screen complete. Do not claim the UI is finished until this checklist has been reviewed.

---

## 7. Unslop — Product-specific UI Craft Review

**Source:** [heydamir/unslop](https://github.com/heydamir/unslop), by Damir Sokolovsky, licensed CC BY 4.0. The project-local copy is at `.agents/skills/unslop/`; retain its attribution and license when sharing or adapting it.

**When to apply:** Whenever the user asks to design, build, polish, audit, or revise a UI screen. Read `.agents/skills/unslop/SKILL.md` and its relevant references before making substantial visual changes.

### Operating rules

1. Audit the actual screen and identify concrete issues before proposing visual changes.
2. Derive the visual direction from this product's purpose, audience, and existing identity—not from trends or generic templates.
3. Preserve approved product requirements, information architecture, existing features, and the project's `design.md` / established design tokens. Unslop is a craft review, not permission to replace the product's identity.
4. For substantial redesigns, present the audit and visual direction first and wait for approval. Skip that pause only when the user has explicitly asked for direct implementation.
5. Apply the Unslop passes in their documented order, but adapt every rule to the real product and its usability needs. Do not force a full-width hero image, one-hero composition, or any other pattern where it conflicts with the product's actual workflow.
6. Keep accessibility, responsive behavior, RTL/LTR correctness, contrast, and the existing Light/Dark/System appearance requirements intact.
7. Do not add paid image services, paid dependencies, external services, or new recurring costs. Image generation or any paid operation requires explicit approval; prefer existing/free assets and the established product materials.
8. Do not install Playwright, Chromium, or other packages merely to enable optional Unslop scripts. First check whether the project already has the needed tooling and whether the task requires it.
9. Respect Book Maker's local-first PWA architecture, IndexedDB data ownership, privacy boundaries, and free-only constraint. Do not add cloud services, telemetry, authentication, or remote processing under the pretext of visual refinement.
10. Never modify unrelated screens or code just to make them look different. If the UI is already sound, report that and suggest only small, evidence-based refinements.

**Definition of done:** The actual rendered screen has been reviewed at relevant viewport sizes and themes; identified issues are addressed; the existing design system and product decisions remain intact; and any checks that could not be run are clearly reported.

---

## 8. Motion & Loading System

For every UI implementation, audit and apply `MOTION_AND_LOADING.md` before introducing transitions, entrance effects, or loading placeholders.

- Reuse the shared duration/easing tokens; do not add competing motion systems.
- Prefer transform/opacity; avoid animated layout geometry except documented cases such as accordion expansion.
- Apply the ten interaction patterns only where they improve feedback and preserve the product's existing design language.
- Respect reduced motion, RTL/LTR, touch devices, Light/Dark/System themes, keyboard access, and screen readers.
- Choose skeleton only when the incoming content shape is known; match final geometry exactly and provide timeout/error/retry handling.
- Never strand hidden content when JavaScript or IntersectionObserver fails.
- Review the live demos before implementation: `motion-demo.html` and `skeleton-demo.html`.


---

## 9. Wondel.ai External Skills — Curated Methods

Before product discovery, UX, interface design, code-quality, architecture, performance, or documentation work, consult `WONDELAI_SKILLS.md` and load only the relevant upstream skill(s) from [wondelai/skills](https://github.com/wondelai/skills). Apply the adoption and conflict-resolution rules in that guide.

- These frameworks supplement—not replace—this file's existing working standards, Unslop, and Motion & Loading rules.
- Do not load all skills indiscriminately or turn every recommendation into a feature.
- Upstream skill contents are MIT-licensed; preserve attribution when copying/adapting any source material.
- No paid tools, dependencies, services, or recurring costs may be introduced.
