# Book Maker — Design System

> **Status:** Approved visual direction and implementation guidance for the Book Maker UI.
> **Scope:** Product interface, book library, import flow, cover designer, editor, reader, and responsive behavior.
> **Important:** This document describes the intended design. It does not mean every visual feature is already implemented or tested.

## 1. Product design direction

Book Maker should feel like a calm, crafted digital book studio: warm, editorial, focused, and approachable.

The visual language combines:
- **Editorial clarity:** typography and content structure lead; decoration stays secondary.
- **Warm minimalism:** soft paper-like surfaces, restrained borders, generous whitespace, and subtle depth.
- **Creative flexibility:** the interface makes it easy to shape a book without looking like a complex desktop-publishing suite.
- **Content-first design:** the book and its pages are the focus, not dashboards, controls, or decorative cards.

Avoid:
- A childish or toy-like appearance.
- Excessive gradients, glass effects, shadows, badges, or decorative outlines.
- Dense toolbars that compete with the content.
- A Word/desktop-publishing imitation with dozens of permanent controls.
- Fixed layouts that break with Arabic, mixed-language content, or narrow screens.

## 2. Existing visual foundation

> **Decision, 27 December 2026 (overrides the green palette below):** the app identity is two user-selectable themes, **Burgundy/Wine** and **Ocean Breeze**, used visibly (header, primary actions, selected states, section accents), in light and dark. The glass side menu and Arabic as the default interface language stay. Tokens live in `prototype/index.html`.

The current prototype already establishes a warm neutral + muted green direction. Preserve and refine it rather than introducing an unrelated palette.

### Core interface colors

| Token | Current value | Intended use |
|---|---|---|
| App background | `#f5f4f0` | Main warm canvas |
| Surface / panel | `#ffffff` | Main panels and elevated surfaces |
| Primary text | `#20231f` | Headings and readable body text |
| Secondary text | `#777d75` | Supporting labels and metadata |
| Divider / border | `#e7e8e1` | Quiet separators and outlines |
| Primary accent | `#557a68` | Primary actions, selected states, key highlights |
| Soft accent | `#e9f0eb` | Muted green surfaces and selected backgrounds |
| Warm surface | `#f3eee5` | Secondary warm panels |

These values are the existing prototype foundation, not a reason to hardcode colors in every component. Implement them as semantic design tokens so themes can evolve centrally.

### Color rules

- Keep one clear primary accent: muted botanical green.
- Use warm off-white as the general app canvas; use white for distinct working surfaces.
- Use semantic colors only when meaning is clear (success, warning, error); do not use them as decoration.
- Keep text contrast strong on every surface.
- Avoid introducing multiple competing gray shades.
- Do not use color alone to communicate status or validation.
- Theme colors for the **book itself** may differ from the application interface. A book theme must not recolor the entire editor UI.

### Dark appearance

Dark appearance must be designed as a first-class theme, not as a simple inversion.

- Use deep, comfortable neutral surfaces rather than pure black as the default canvas.
- Keep panels distinguishable through surface levels, borders, and spacing—not heavy shadows.
- Preserve the muted green accent while checking contrast in its dark-theme form.
- Keep primary, secondary, disabled, and placeholder text readable.
- Preview the actual book page separately: the app can be dark while the book page remains paper/light if the user chooses.
- Do not finalize dark-theme hex values until they are checked against text, controls, focus indicators, and book-preview surfaces.

## 3. Typography and repository fonts

Use the font files already stored in `/fonts`. Do not add external font services or download dependencies for the core UI.

| Font file | Intended role |
|---|---|
| `Inter-VariableFont_opsz,wght.ttf` | Primary English UI, controls, and Latin interface text |
| `Cairo-VariableFont_slnt,wght.ttf` | Highlighted Arabic words and phrases only; ordinary Arabic uses the system font |
| `ADLaMDisplay-Regular.ttf` | Optional expressive display/accent use where its glyph coverage is suitable |
| `AgrozzaDemoRegular.ttf` | Optional cover/title experimentation only after checking readability and glyph coverage |

Typography rules:
- Ordinary English uses Inter; highlighted English uses ADLaM Display.
- Ordinary Arabic uses the system font; highlighted Arabic uses Cairo.
- Important words and phrases use direct text highlighting, never rounded rectangular chips or boxed pills. Multiple highlight colours may appear in the same paragraph.
- Existing books inherit these presentation rules without rewriting or migrating their text data.
- Inter and Cairo are the dependable default pair for the interface.
- Choose fonts by script, not by the selected interface language alone; mixed Arabic/Latin content must render correctly within the same page.
- Use a small, consistent type scale and clear hierarchy. Avoid introducing a new size for every component.
- Body text must prioritize long-form reading comfort.
- Never use a thin/light weight for small text.
- Display fonts are accents, not body fonts or control labels.
- Check font licensing and embedding permissions before shipping the font files in a public release.

## 4. Layout, spacing, and shape

- Use the 8-point spacing system: **8 / 16 / 24 / 32 px**.
- Use a consistent content width and readable line length for long-form text.
- Prefer calm rounded rectangles with restrained corner radii; avoid excessive pill-shaped containers.
- Use thin dividers and subtle elevation only where they clarify grouping.
- Keep alignment deliberate and consistent across each screen.
- Avoid horizontal scrolling in application screens.
- Maintain clear focus indicators for keyboard navigation.
- Use one primary visual hero per screen; keep all other information and controls secondary.
- On screens where a real book cover or page preview is relevant, use it as the visual hero. Do not invent decorative imagery just to fill space.

## 5. Navigation and screen composition

### Book library
- Covers are the primary visual anchors.
- Keep search, sorting, and create/import actions easy to find.
- Show useful metadata quietly: title, author, last opened/edited, and reading progress when available.
- Empty states should explain the next action without overwhelming the screen.

### Create and import
- Make the source choice obvious: text, JSON, images, or a combination.
- Use a clear step sequence and show a preview before creating or changing a book.
- Explain validation errors beside the relevant field.
- Never silently replace existing content.

### Cover designer
- This is a dedicated step before entering the editor.
- Support the two approved directions:
  1. **Image cover:** choose an image, adjust crop and position, then add book metadata.
  2. **Typography cover:** place the book title over a chosen color, background, or pattern without requiring a photo.
- Allow title, subtitle, optional author, font, color, alignment, and layout customization.
- Keep a live preview visible while editing.
- The cover should look like a real book cover, not a generic app card.
- Support Arabic RTL and English LTR without clipping or awkward line breaks.

### Book editor
- The content remains the main focus.
- Keep editing tools contextual: show relevant controls when an element is selected.
- Keep chapter/page navigation accessible but collapsible on smaller screens.
- Keep the properties panel optional and hideable.
- Make the difference between editing and previewing unmistakable.
- Preserve the same underlying content when switching between organization and visual preview.
- Do not make the editor resemble a full desktop publishing application.

### Reader
- Reading is distraction-free and mobile-first.
- Flow/Reflow is the default reading mode on phones.
- Page mode preserves the page layout and supports zoom/pan where appropriate.
- Reading typography, line length, spacing, and contrast take priority over decorative UI.
- Keep reader controls quiet and easy to reveal.

## 6. Responsive behavior

### Mobile
- Design for a narrow screen first.
- Prioritize reading and the current editing task.
- Convert chapter/page navigation into a drawer, sheet, or compact switcher.
- Stack content and properties vertically; do not squeeze desktop columns into a phone.
- Keep touch targets comfortable and controls reachable.
- Avoid persistent toolbars that consume the reading/editing area.

### Tablet and desktop
- Use available width for navigation, editor, preview, and optional properties where useful.
- Multi-column editor layouts are allowed only when each column remains readable and can be collapsed.
- Do not change the underlying content model between screen sizes.
- Keep keyboard navigation and visible focus states.

## 7. Language, direction, and mixed content

- The interface defaults to English; Arabic is available as a user-selectable interface language.
- Interface language is independent from the language of the book.
- Switch the interface direction with its language: English **LTR**, Arabic **RTL**.
- Book content must support Arabic, German, English, and mixed scripts on the same page.
- Set direction at the content-block level when necessary; do not force the whole book into one direction.
- Keep punctuation, lists, tables, numbers, and inline Latin terms correct in RTL paragraphs.
- Test long Arabic titles, German compound words, mixed-script headings, and narrow-screen wrapping.

## 8. Motion and interaction

- Motion should be subtle, purposeful, and quick; otherwise omit it.
- Use transitions to clarify state changes, opening panels, and preview updates—not as decoration.
- Button labels stay on one line; shorten wording rather than wrapping.
- Every interactive control needs a clear hover, pressed, disabled, and focus state where applicable.
- Provide text explanations for errors; color alone is insufficient.
- Confirm destructive actions and make recovery paths clear.
- Respect reduced-motion preferences.

## 9. Accessibility and readability

- Maintain sufficient contrast for text, controls, borders, and focus indicators.
- Give interactive elements accessible names and logical keyboard order.
- Do not rely on hover as the only way to reveal an action.
- Keep focus visible and unobscured.
- Support zoom and enlarged text without clipping core actions.
- Use semantic headings and labels.
- Check the actual rendered surface, including images, overlays, and dark appearance.

## 10. Book themes vs application theme

Keep two independent layers:

1. **Application theme:** the interface appearance and its light/dark surfaces.
2. **Book theme/template:** the visual style applied to the book's pages and content.

Initial book templates remain:
- **Editorial:** restrained, text-led, publication-like.
- **Academic:** structured, clear, reference-friendly.
- **Colorful:** expressive but controlled, with readable contrast.
- **Minimal:** quiet, spacious, and low-decoration.

Changing a book template must never change or damage its content. The user can change templates later without losing text, images, or structure.

## 11. Design QA checklist

A screen is ready for review only when all applicable checks pass:

- [ ] One clear visual hero; supporting information stays secondary.
- [ ] The existing warm-neutral and muted-green identity is preserved.
- [ ] Semantic color tokens are used instead of scattered hardcoded colors.
- [ ] Text is readable on every surface in light and dark appearances.
- [ ] Spacing follows 8 / 16 / 24 / 32 px.
- [ ] Typography uses the repository fonts appropriately and remains readable.
- [ ] Arabic RTL, English LTR, and mixed-script content render correctly.
- [ ] No horizontal scrolling or clipped controls on supported mobile widths.
- [ ] Desktop layouts use space without forcing unnecessary columns.
- [ ] Buttons remain single-line and interactive states are clear.
- [ ] Keyboard focus is visible; controls have accessible names.
- [ ] Errors are explained in text beside the relevant field.
- [ ] Motion is purposeful and respects reduced-motion preferences.
- [ ] The screen has been checked at mobile and desktop sizes.
- [ ] No content, source file, or book data is altered by a visual theme change.

## 12. Implementation boundaries

- This document is a design specification, not evidence of implementation.
- Reuse the existing prototype direction and repository fonts before adding assets or dependencies.
- Keep the interface local-first and compatible with the approved Web App / PWA architecture.
- Do not add paid fonts, remote font APIs, analytics, cloud services, or external asset services.
- Do not upload book content, images, or OCR text to implement visual features.
- Do not deploy or publish without the user's explicit approval.
- If a visual requirement conflicts with reading comfort, accessibility, privacy, or data integrity, those priorities win.

## 13. Source of truth

Read this document together with:
- `SKILL.md` — engineering workflow and mandatory UI rules.
- `PRODUCT_VISION_V2.md` — product direction and boundaries.
- `PRODUCT_DECISIONS.md` — detailed approved product decisions.
- `PLAN.md` — project stages and implementation status.

If a visual decision conflicts with product architecture or privacy requirements, the product and privacy decisions take precedence.
