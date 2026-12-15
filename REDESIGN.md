# UniPath — Premium Redesign (2026-12-15)

Modern, clean, premium visual redesign. Static site, same file structure, no build step.

## What changed
- **Typography:** Inter UI (tight tracking) + Fraunces italic serif accent in the hero headline. Replaced Outfit/Plus Jakarta Sans.
- **Colour system:** warm paper background (#f7f7f5), zinc ink text, hairline borders, refined brand palettes (all 6 colour themes kept: oceanic/emerald/sunset/amethyst/cyber/amber). True zinc dark mode (#09090b).
- **Sidebar:** deep-ink (#0a0f1e) in both themes, muted nav, pill active state with teal icon accent.
- **Topbar:** frosted-glass blur, hairline border, refined search/notification/theme buttons.
- **Hero:** contained premium card, subtle radial brand glows, serif-italic accent, pill feature tags, stat strip with tabular numerals, photo card + frosted HUD cards with hover zoom.
- **Cards/components:** flat white surfaces, 1px borders, subtle layered shadows, hover lift; university cards, country spotlights, applications, documents, kanban, timeline, tools, matcher, essays, modals, command palette, toasts, tags/badges all restyled.
- **Buttons/forms:** ink primary button (inverts in dark mode), 10px radius, focus rings, custom select chevron, accent checkboxes.
- **Micro-interactions:** view fade-in, card lifts, image zooms, button press scale; `prefers-reduced-motion` respected. Custom scrollbar + selection colour.
- **Bug fix:** `css/kanban.css` existed but was never linked in index.html — now linked.
- **Responsive:** tightened paddings/hero/buttons at 1100/860/560px breakpoints.

## Preserved (verified)
- Zero JS changes: all modules in `js/`, `data.js`, tab switching (`data-tab` × 8 = views × 8), theme toggle, colour themes, and all `unipath_*` localStorage keys untouched.
- All element IDs the JS queries are present (grep cross-check). One pre-existing exception: `kanban-board` is queried in tracker.js but exists nowhere in the original HTML either — unchanged from original.
- `assets/images/*.png` references untouched (assets live on Ahmad's laptop, not in this copy).
- HTML parses cleanly, CSS braces balanced, `node --check` passes on all JS, local `http.server` serves index + all CSS/JS with 200s.

## Not verified
- No headless browser in this environment, so no screenshot/console check; layout verified structurally only.
- Images/candidate-console not in this working copy, so hero/card imagery couldn't be eyeballed.
