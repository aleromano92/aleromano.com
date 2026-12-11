# Design

This folder holds the approved design of aleromano.com and the rules for building it.

| File | What it is |
| --- | --- |
| [`components.md`](components.md) | The specification: Tokens, Primitives, page sections, states, motion, accessibility, edge cases. |
| [`reference/index.html`](reference/index.html) | The Reference: the prototype the design was approved on, built into one page. |
| `reference/src/` | The Reference's sources: `theme.css` (Tokens), `site.css` and `pages.css` (components), `js/` (behaviour and the two Scenes), HTML fragments, the Mark and the Wordmark. |
| `reference/assets/` | Final image assets: favicon set, touch icon, social card, portrait masters. |
| `reference/img/` | Downscaled copies of site images, only so the Reference renders. Never ship these. |
| `reference/tools/dslint.cjs` | The Token checker the fitness function in `src/design-system.test.ts` is ported from. |

The decisions behind it are [ADR-0017](../adr/0017-raw-visual-values-live-only-in-the-token-file.md)
(Tokens and Primitives, enforced),
[ADR-0018](../adr/0018-animated-scenes-draw-on-a-pixel-budget.md) (Scenes on a pixel budget) and
[ADR-0019](../adr/0019-the-404-black-hole-is-simulated-not-drawn.md) (the 404 black hole is a
simulation).
The vocabulary is in the Design section of [`CONTEXT.md`](../../CONTEXT.md).

## Looking at the Reference

Serve the folder with any static server and open it in a browser:

```sh
cd docs/design/reference && python3 -m http.server 4400
```

Every page is a hash route of the same file: `#home`, `#blog`, `#tags`, `#post`, `#picks`,
`#issue`, `#about`, `#cv`, `#contact`, `#lost` (the 404 page). The dark bar at the bottom
switches page and Theme and replays the intro. It is part of the prototype, not of the design.

After editing a source file, rebuild the page and re-run the checker:

```sh
node build.cjs
node tools/dslint.cjs src/theme.css src/site.css src/pages.css src/js/*.js
```

## Where the Reference lives in the site

| In the Reference | In the site |
| --- | --- |
| `src/theme.css` | `src/styles/theme.css` |
| `src/site.css`, `src/pages.css` | `src/styles/base.css`, `src/styles/prose.css` and the `.css` file next to each component |
| The markup of each component | `src/components/ui/` (Primitives) and `src/components/<area>/` |
| `src/js/scene-horizon.js`, `src/js/scene-lost.js` | `src/scenes/horizon/`, `src/scenes/lost/` |
| `src/js/core.js`, `src/js/site.js` | `src/scripts/` |
| `tools/dslint.cjs` | `src/design-system/checker.ts`, run by `src/design-system.test.ts` |

Every Primitive, in every variant and state, is on the site's showcase page at `/admin/ui`.

These parts of the Reference are prototype, not design, and have no counterpart in the site:
the hash router and the page switcher bar (`proto.css`, `[data-go]`, `[data-page-select]`); the
canned AI answers and the simulated form submission in `js/site.js`; the Google Fonts link (the
site self-hosts its fonts); the generated HTML fragments as content (they are snapshots of real
content, there to show the markup); the streamlines of the Mark in `src/gargantua.js` and the
drawing code of `js/scene-lost.js`, because the site simulates the 404 black hole instead
([ADR-0019](../adr/0019-the-404-black-hole-is-simulated-not-drawn.md)).

## Rules for design work

1. The Reference decides how something looks. The specification decides how it behaves, which
   states it has and what it must do for keyboard and screen reader users. If the two disagree,
   or neither covers a case, ask Alessandro instead of guessing.
2. No raw visual value outside `src/styles/theme.css`, and no ad-hoc restyling of a Primitive.
   If a design need is not covered, the fix is a new Token or a new variant, not a one-off
   rule in a page.
3. Every text that a visitor reads exists in English and in Italian.
4. A change is checked in both Themes at 1280×800 and 390×844, with motion on and with
   `prefers-reduced-motion: reduce`. The pull request lists what was compared with the
   Reference and every deliberate difference.
5. The repository gates apply as always: no code comments, the complexity gate, the
   architecture tests, the bundle budget and the design system gate.
