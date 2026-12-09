# Raw visual values live only in the token file

The site's styles grew one page at a time. The same button was restyled in several components,
the About page carried 1,683 lines of its own CSS, and the Slidev decks, with a small token set
of their own (`--ale-*`), ended up looking better than the site. The redesign replaces this with
a design system: every visual value is a named Token, every repeated element is a Primitive,
and a check stops both from eroding again.

## Decisions

- **One file holds the raw values.** `src/styles/theme.css` is the only file that may contain a
  colour, font family, font size, letter spacing, spacing step, radius, border width, shadow,
  duration, easing or layer number. Every other stylesheet, component and script refers to a
  Token. Relative values that carry no design decision stay legal: `0`, `auto`, percentages and
  `em`.
- **Text styles are composite Tokens.** A `--text-*` Token holds weight, size, line height and
  family together, and components set `font: var(--text-…)`. Size and line height cannot drift
  apart, and a heading looks the same wherever it is used.
- **Themes remap Tokens; components never branch on the theme.** Light and dark are two sets of
  values for the same names. The Stage is a third remap, applied to a subtree, for sections that
  are dark in both themes. The dark values appear under two selectors (system preference and an
  explicit choice), and the check requires the two blocks to be identical.
- **Breakpoints are a closed list.** Media queries cannot read custom properties, so the widths
  `58rem`, `40rem`, `24rem` and `21.5rem` are enforced as a list instead.
- **Scenes read their colours from Tokens too.** Canvas code gets `--tone-*` values through
  `getComputedStyle`, so a palette change is still a one-file edit and scripts carry no colour
  literals.
- **Primitives live in `src/components/ui/`.** Raw `<button>`, `<dialog>`, `<input>`,
  `<textarea>` and `<select>` elements are allowed only there. Pages and page shells compose
  Primitives and carry layout, not appearance.
- **The decks use the same file.** `presentations/style.css` imports the site's Tokens, and the
  `--ale-*` set goes away, so site and decks cannot drift apart.
- **A fitness function enforces all of this, with no exceptions** (ADR-0002).
  `src/design-system.test.ts` scans `src/` and the decks in `presentations/`, fails on any
  violation and names the file and the declaration. While the redesign was in progress,
  legacy files sat in a baseline that only shrank; the redesign ended when the baseline was
  empty, and the baseline was removed. `src/architecture.test.ts` keeps raw form controls and
  dialogs inside `src/components/ui/` and style blocks out of pages. The rules were proven on
  the prototype first: `docs/design/reference/tools/dslint.cjs` reports zero violations on
  the reference.
- **Every Primitive is on one page.** `/admin/ui` shows each Primitive in every variant and
  state, on the page and on the Stage, so a change to one is seen everywhere it applies.
- **The approved design is frozen in the repository.** `docs/design/reference/` is the prototype
  the design was approved on, and `docs/design/components.md` specifies each component.
  Implementation work is checked against them.

## Consequences

- A new size or colour is a deliberate edit to the Token file, visible in review. That friction
  is the point.
- Spacing Tokens are named after their pixel value (`--sp-24` is `1.5rem`). The names stay
  readable next to the prototype's measurements, at the cost of not being semantic.
- We keep plain CSS in Astro's scoped styles. A utility framework or Stylelint could enforce
  similar rules, but each adds a tool and a build step, and this project already expresses its
  conventions as Vitest fitness functions.
