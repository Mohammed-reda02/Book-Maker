# Motion & Loading System

A shared implementation reference for polished, fast, accessible interface motion and honest loading states.

**Applies to:** all interactive UI in this project.
**Principle:** motion supports orientation and feedback; it must never delay the task, hide content after a script failure, or compromise accessibility.
**Compatibility:** preserve the project's existing design tokens, component architecture, Light/Dark/System modes, responsive behavior, and RTL/LTR support.

## 1. Five rules before coding

1. **Keep motion short.** Use 120ms for micro-interactions, 180ms for small menus/tabs, 240ms for dialogs/cards, 320ms for in-page movement, and up to 600ms for first-entrance reveals. Avoid durations above 600ms.
2. **Start quickly, settle softly.** Use the shared ease-out curve for entrances. Avoid linear movement for UI transitions. Use the swift curve for spatial movement and the exit curve for dismissals.
3. **Limit simultaneous motion.** At most two meaningful elements should animate at once. Stagger sibling items by 60–90ms, never more.
4. **Respect reduced motion.** Reduced-motion users receive the same information and state changes without decorative movement.
5. **Never animate the task itself.** Do not make users wait for a spinner, submit action, search result, payment, or requested content to finish a decorative animation.

## 2. Shared motion tokens

Define these once in the project's global token layer. If equivalent tokens already exist, map to them rather than creating duplicates.

```css
:root {
  --dur-1: 120ms; /* press, micro feedback */
  --dur-2: 180ms; /* popover, tab content */
  --dur-3: 240ms; /* modal, card */
  --dur-4: 320ms; /* in-page movement */
  --dur-5: 600ms; /* first entrance */

  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-quart: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-swift: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
}
```

**Performance contract:** the default animated properties are `transform` and `opacity`. Do not animate width, height, top, left, margin, padding, or layout geometry. A shadow, filter, or border-color may change on hover as a restrained visual enhancement, but those properties are not compositor-only; do not describe them as GPU/compositor-only motion or use them for continuous animation. Use `will-change` only on elements with measured need, and remove it when the motion ends.

## 3. The ten reusable interaction patterns

| # | Pattern | Motion | Duration | Notes |
|---|---|---|---:|---|
| 1 | Dialog / modal | Backdrop opacity; panel opacity + scale 0.96→1 + Y 8px→0 | 240ms in / 180ms out | Keep scale between 0.95 and 0.98. Exit is shorter. |
| 2 | Hero entrance | Each line rises 14px and fades in | 600ms each | Stagger 0/90/180/270ms; only for first meaningful entrance. |
| 3 | Scroll reveal | Y 24px→0 + opacity | 600ms | IntersectionObserver; unobserve after first reveal. Never leave content hidden if JS fails. |
| 4 | Button press | Scale 1→0.97 | 120ms | Hover may use a restrained static state change; no bounce. |
| 5 | Card hover | Y 0→−4px (optional −6px) | 240ms | Use transform, not margin/top. Disable hover lift on touch. |
| 6 | Tab indicator | Indicator translate only; content opacity | 320ms / ~150ms | Respect logical direction and RTL; prefer translateX with direction-aware sign or logical positioning. |
| 7 | Popover / dropdown | Scale 0.96→1 + Y −4px→0 + opacity | 180ms | Set transform-origin to the anchor edge. |
| 8 | Toast | Y 16px→0 + scale 0.98→1 + opacity | 300ms in / 200ms out | The only pattern where the spring curve is appropriate; keep overshoot subtle. |
| 9 | Accordion | Reveal content with grid rows 0fr→1fr + opacity | ~280–320ms | Deliberate layout-animation exception: use only when content expansion is essential. Inner wrapper must have min-height:0 and overflow:hidden. |
| 10 | Image thumbnail | Image scale 1→1.04 inside clipped frame | 400–600ms | Keep the card/frame stationary; respect reduced motion. |

### Dialog example

```css
.dialog-backdrop {
  opacity: 0;
  transition: opacity var(--dur-3) var(--ease-out);
}
.dialog {
  opacity: 0;
  transform: scale(.96) translateY(8px);
  transition: opacity var(--dur-3) var(--ease-out),
              transform var(--dur-3) var(--ease-out);
}
.dialog-backdrop[data-open="true"] { opacity: 1; }
.dialog-backdrop[data-open="true"] .dialog {
  opacity: 1;
  transform: scale(1) translateY(0);
}
.dialog-backdrop[data-closing] {
  transition-duration: 180ms;
  transition-timing-function: var(--ease-in);
}
```

### Scroll reveal safety

Do not ship hidden-by-default content that depends on JavaScript to become visible. Either keep content visible by default and add a `.js` enhancement class before the page renders, or use a progressive-enhancement state that cannot strand content when the observer is unavailable. Observe once and unobserve after reveal.

```js
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
```

## 4. Reduced motion

Add one global policy, then allow components to refine it. Do not remove information, status feedback, or state transitions.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }

  /* Skeletons remain visible as a static shape; no shimmer or pulse. */
  .sk::after { content: none; animation: none; }
  .sk--pulse { animation: none; opacity: 1; }

  /* Keep state changes perceivable without spatial movement. */
  .motion-enter,
  .motion-exit {
    transform: none !important;
  }
}
```

## 5. Loading state decision

Ask: **Do we know the shape of the content that will arrive?**

| Situation | Use | Reason |
|---|---|---|
| Expected load under 300ms | Nothing | Avoid a flash that appears slower than no indicator. |
| Known list, card, table, profile, or detail layout | Skeleton | It previews the actual content structure. |
| Unknown result shape, upload, payment, export, or open-ended search | Spinner or progress | A skeleton would falsely promise a shape. |
| Small action inside a button | Inline spinner or concise loading label | A full skeleton is disproportionate. |

Do not show a skeleton when cached data is already available in state.

## 6. Skeleton design contract

A skeleton is useful only when it reserves the same geometry as the final content. Match:
- The same outer container, padding, gaps, grid, and number of items.
- The exact line-height container height; the placeholder bar sits inside it and is shorter.
- The same image aspect ratios, avatar dimensions, row heights, and card dimensions.
- A stable minimum content height so the page does not jump when data arrives.
- Skeleton and final content in the same grid cell/overlay when cross-fading, so the container retains its height.

Useful shapes: text line; three-line paragraph (100% / 94% / 62%); card with cover/title/body/author; aspect-ratio image; circular avatar; table with the same column grid and row height; full-page shell.

### Skeleton tokens

Map these to the project's existing semantic surfaces and theme tokens. Do not introduce a second unrelated color palette if the design system already defines skeleton/base/muted tokens.

```css
:root {
  --sk-base: #E9E9EF;
  --sk-shine: #F7F7FA;
  --sk-border: rgba(15, 15, 21, .07);
  --sk-surface: #FFFFFF;
  --sk-radius: 8px;
  --sk-radius-lg: 12px;
  --sk-lh-title: 22px;
  --sk-lh-body: 18px;
  --sk-bar-title: 14px;
  --sk-bar-body: 10px;
  --sk-row: 44px;
  --sk-avatar: 24px;
  --sk-shimmer: 1500ms;
  --sk-pulse: 1400ms;
}
[data-theme="dark"] {
  --sk-base: #1B1B23;
  --sk-shine: #2A2A36;
  --sk-border: rgba(255,255,255,.08);
  --sk-surface: #12121A;
}
```

The sample colors above are reference values only. For implementation, derive them from the project's actual light/dark surfaces and check contrast. In dark mode the shine should be only modestly brighter than the base, never a harsh white flash.

### Skeleton shimmer and pulse

Use one loading treatment consistently across a loading region:
- **Shimmer:** 1.4–1.6s linear sweep; appropriate for short waits on known cards/lists/tables.
- **Pulse:** 1.2–1.5s ease-in-out opacity; appropriate for longer waits, large surfaces, or weaker devices.
- Do not mix shimmer and pulse in the same loading region.
- In RTL, the shimmer travels from right to left.
- Under reduced motion, remove shimmer/pulse and show a clear static placeholder.

```css
.sk {
  position: relative;
  overflow: hidden;
  background: var(--sk-base);
  border-radius: var(--sk-radius);
}
.sk::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent, var(--sk-shine), transparent);
  animation: sk-sweep 1500ms linear infinite;
}
@keyframes sk-sweep {
  to { transform: translateX(100%); }
}
[dir="rtl"] .sk::after { animation-direction: reverse; }

.sk--pulse::after { content: none; }
.sk--pulse { animation: sk-pulse 1400ms ease-in-out infinite; }
@keyframes sk-pulse {
  0%, 100% { opacity: .62; }
  50% { opacity: 1; }
}
```

## 7. Timing, timeout, and failure handling

Use these as starting points, adjusted to the real task:
- Delay before showing a skeleton: ~300ms.
- If shown, keep it visible long enough to avoid flicker (typically 300–450ms total); do not artificially delay critical content when that would harm responsiveness.
- Set a finite timeout appropriate to the request (10s is a reasonable example, not a universal constant).
- A timeout or request failure must end the skeleton and show a useful error state with a retry path where appropriate.
- Do not keep a skeleton animating forever.
- Do not use `display:none` during a cross-fade if it causes layout collapse.

Accessibility:
- Set `aria-busy="true"` on the loading container.
- Set `aria-hidden="true"` on decorative skeleton shapes.
- Provide one concise `role="status"` announcement outside the decorative skeleton.
- Announce errors and make retry controls keyboard accessible.

## 8. Page transitions and mobile sheets

- Use the View Transitions API only as progressive enhancement; unsupported browsers must retain a normal navigation/state transition.
- A mobile bottom sheet may enter with translateY(100%)→0 and backdrop opacity, around 320ms.
- Never make navigation or content access depend on the animation completing.

## 9. Implementation and review checklist

- [ ] Audit existing transitions before adding new ones; reuse tokens and components.
- [ ] Use transform/opacity for default motion; no animated layout geometry.
- [ ] Keep durations within the token scale and stagger at 60–90ms max.
- [ ] No more than two simultaneous animated elements.
- [ ] Entrances, exits, focus states, and touch behavior all work.
- [ ] RTL direction and transform-origin are correct.
- [ ] Light, Dark, and System themes use appropriate semantic surfaces.
- [ ] prefers-reduced-motion removes decorative movement without hiding feedback.
- [ ] Skeleton matches final geometry and item count; no layout shift.
- [ ] Cached content does not flash a skeleton.
- [ ] Loading always resolves to content or an error/retry state.
- [ ] Keyboard, screen-reader, and touch behavior remain usable.
- [ ] Test the real UI at mobile and desktop widths; report any untested state.

## 10. Live examples

- `motion-demo.html`: standalone interactive examples for modal, hero entrance, scroll reveal, button press, card hover, tabs, popover, toast, accordion, image zoom, and loading placeholders.
- `skeleton-demo.html`: focused skeleton-to-content example with loading/error states and reduced-motion support.

The source brief also mentioned MP4 recordings (`motion-demo.mp4` and `skeleton-demo.mp4`); those recordings were not supplied as files, so they are not represented as if they were included. The HTML demos are self-contained and work without external libraries or paid services.
