# Component specification

How every part of the redesigned site looks, behaves and is built. The Reference
(`reference/index.html`, sources in `reference/src/`) is the visual truth; this document adds
what a screenshot cannot show: states, behaviour, accessibility, edge cases and where things
live in the codebase. Selectors named here exist in `reference/src/site.css` or
`reference/src/pages.css`, where the exact declarations are.

Contents: [Foundations](#foundations) · [Primitives](#primitives) · [Site chrome](#site-chrome)
· [Home](#home) · [Blog](#blog) · [Post](#post) · [Weekly Picks](#weekly-picks) ·
[About](#about) · [CV](#cv) · [Contact](#contact) · [404](#404) · [Away page](#away-page) ·
[Overlays](#overlays) · [Motion](#motion) · [Accessibility](#accessibility) · [Assets](#assets) · [Wording](#wording)

## Foundations

### Tokens

All Tokens are declared in `reference/src/theme.css`, which becomes `src/styles/theme.css`
unchanged. The old `--color-*`, `--font-size-*`, `--border-radius*`, `--container-*` and
`--breakpoint-*` names are removed as their last user is migrated.

| Group | Tokens | Use |
| --- | --- | --- |
| Surfaces | `--bg`, `--surface`, `--tint`, `--code-bg`, `--glass` | Page, raised panels, hover and helper fills, code blocks, header opacity |
| Text | `--ink`, `--ink-2`, `--accent`, `--on-accent` | Body text, secondary text (still AAA on `--bg` and `--surface`), links and primary actions, text on accent |
| Lines | `--line`, `--line-strong` | Hairlines and emphasised rules. Both are `--bw-1` wide; they differ by colour only |
| Feedback | `--code-add`, `--code-del`, `--code-kw` | Success and error text, diff lines, status pills; `--code-kw` is the accent darkened to pass 7:1 on `--code-bg` |
| Stage | `--stage`, `--stage-2`, `--on-stage`, `--on-stage-2`, `--stage-line`, `--gold`, `--gold-hot`, `--ember`, `--violet`, `--void` | Raw values of the dark Stage. Components never use these directly: inside `.stage` the ordinary names are remapped to them |
| Scene | `--hz-*`, `--disc-*`, `--aura`, `--rim`, `--hl-*`, `--mk-*`, `--tone-*`, `--halo-*`, `--stage-glow`, `--lost-glow`, `--signal-burn` | The Horizon, the Mark and the 404 Scene. `--tone-*` are `r, g, b` triplets read by canvas code |
| Fonts | `--font-display` (Fraunces), `--font-body` (Nunito Sans), `--font-mono` (Fira Code) | |
| Sizes | `--fs-50` to `--fs-800` | Only where a text style needs one property changed |
| Text styles | `--text-hero`, `--text-h1`, `--text-h1-long`, `--text-h1-scene`, `--text-h2`, `--text-h3`, `--text-title`, `--text-subtitle`, `--text-quote`, `--text-tagline`, `--text-body`, `--text-prose`, `--text-lede`, `--text-sm`, `--text-xs`, `--text-ui`, `--text-label`, `--text-micro`, `--text-code`, `--text-code-inline`, `--text-glyph`, `--text-signal` | Set with `font: var(--text-…)` |
| Tracking | `--track-hero`, `--track-display`, `--track-heading`, `--track-tight`, `--track-caption`, `--track-label` | Paired with the text style of the same family |
| Spacing | `--sp-2` to `--sp-128` (named by pixel value), `--gap-fluid`, `--sec-pad` | Margin, padding, gap, inset |
| Dimensions | `--hd-h` (header), `--mark-h`, `--tap` (44px target), `--control` (48px control), `--wrap` (72rem), `--measure` (40rem), `--page-top`, `--stick-top`, `--hero-foot`, `--hero-reach`, `--hz-r`, `--hz-cx`, `--hz-cy` | |
| Shape | `--r-xs`, `--r-sm`, `--r-lg`, `--r-pill`; `--bw-1`, `--bw-2`, `--bw-3` | `--r-sm` for controls, `--r-lg` for panels, cards and images; `--bw-3` is the focus ring |
| Depth | `--elev-1`, `--elev-2`, `--elev-3`, `--scrim`, `--scrim-deep`, `--z-header`, `--z-progress`, `--z-notice`, `--z-skip` | Card hover, terminal, overlays |
| Motion | `--dur-fast`, `--dur`, `--dur-slow`, `--dur-theme`, `--dur-hero`, `--dur-intro`, `--dur-ignite`, `--dur-blink`, `--dur-ticker`, `--dur-none`, `--stagger`, `--ease`, `--ease-move` | See [Motion](#motion) |

### Themes and the Stage

- Light is the default. Dark applies when the system asks for it and the visitor has not chosen,
  or when the visitor chose it (`data-theme="dark"` on `<html>`). The choice is stored and applied
  by an inline script in `<head>` before first paint, as today, so there is no flash.
- The dark values are declared twice, once per selector, and must stay identical. The gate
  checks it.
- `.stage` remaps `--bg`, `--surface`, `--ink`, `--ink-2`, `--accent`, `--on-accent`, `--line`,
  `--line-strong` and `--tint` to the Stage palette (gold accent on deep violet). A component
  placed inside a Stage needs no extra rules. The Stage is used by the footer band, the 404
  page, the photo zoom, and the hero and transparent header in the dark Theme.

### Layout

- `.wrap` centres content at `--wrap` with `--sp-20` side padding (more where the device has a
  safe-area inset). Wide layouts keep this centred column at any window size.
- Two-column pages use a 12-column grid with `--sp-24` gutters: text in columns 1–8, which is
  the `--measure` (about 80 characters of body text a line), and a side column in 10–12. Text
  and media in the main column share one right edge. The Reference used columns 1–7;
  Alessandro asked for the wider column when he reviewed the built site.
- Every inner page starts at `--page-top` and opens with an Eyebrow in a 44px slot, so all page
  titles sit at the same height.
- `.site` is a flex column at least as tall as the window and `main` takes the free space, so
  the footer sits at the bottom of the window on short pages.
- `html` has `scroll-padding-top` of the header height plus `--sp-24`, so focused or targeted
  elements are never hidden under the header.

### Breakpoints

Only these widths may appear in media queries.

| Width | Changes |
| --- | --- |
| `58rem` and below | Navigation collapses into the menu. Two-column layouts stack; the side column follows the content and the table of contents is hidden. Card grids go to two columns, and a last odd card spans the row with its image on the left. The hero stacks and the portrait moves below the text. `--page-top` and `--mark-h` shrink. |
| `40rem` and below | Card grids go to one column. The About photo trio shows the first photo full width and two below. |
| `24rem` and below | The Mark shrinks again. |
| `21.5rem` and below | The Wordmark is hidden; the Mark alone is the home link. |

## Primitives

These go in `src/components/ui/`. Each one renders the class from the Reference and exposes its
variants as props. Nothing outside this folder may contain a raw `<button>`, `<dialog>`,
`<input>`, `<textarea>` or `<select>`.

### Button (`.btn`)

| Variant | Look | Use |
| --- | --- | --- |
| `primary` | Accent fill, `--on-accent` text | The one main action of a view |
| `secondary` | Transparent, ink border and text | Supporting actions |
| `sm` modifier | 44px high, smaller text | Tool rows (post tools) |

- Renders an `<a>` when it has an `href` and a `<button type="button">` otherwise. An optional
  leading icon is an inline SVG with `aria-hidden="true"`; an optional trailing arrow is
  `<span class="arr" aria-hidden="true">→</span>`.
- States: hover inverts to ink fill with `--bg` text, lifts 2px and moves the arrow 4px right;
  active presses down 1px; focus shows the global ring; disabled uses `--tint` fill, `--ink-2`
  text, no movement and `cursor: not-allowed`; loading is the disabled state with the label
  replaced (for example "Submitting...").
- Height is `--control`. Labels do not wrap; a row of buttons wraps instead (`.actions`).
- One primary Button per view. Rank is decided per view, not per destination: "Read the blog"
  is primary in the hero and secondary on the 404 page, where "Take me home" leads.

### Link (`.link`, `.tlink`, `.tap`, `.ext`, `.more`)

- `.link`: accent text with a 1px underline that thickens to 2.5px on hover. Used for links in
  running text and stand-alone text links. Links inside `.prose` and the NOW cards get the same
  rule without the class.
- `.tlink`: a title that is a link (card, pick, table of contents). Ink text; on hover the
  title turns accent and gains an underline.
- `.tap`: adds a 44×44 minimum target to a stand-alone link without changing its look. Inline
  links in sentences do not get it.
- `.ext`: appends a north-east arrow to links that leave the site. Always with
  `target="_blank" rel="noopener noreferrer"`. The arrow is never underlined.
- `.more`: bold "see more" link at the end of a section, usually with a trailing `.arr`.
- Arrows (`.arr`, the `.ext` arrow) are inline blocks, so the underline stops before them.

### Icon button (`.icon-btn`)

A 44×44 transparent button holding one 20px stroked SVG. Hover fills with `--tint`. It always
has an `aria-label`. Used for the Theme toggle, the motion toggle and every close button
(`.icon-btn.x`, a cross drawn as SVG, never a text glyph).

### Chip (`.chip`)

A 44px high pill-shaped control with label typography, `--surface` fill and a hairline border.

- As a filter (`<a>`): the selected one has `aria-current="true"` and is filled with ink. A
  count sits in a `<span>` in secondary colour.
- As a choice (`<label class="reason"><input type="radio"><span class="chip">`): the checked one
  is filled with ink; the focus ring is drawn on the chip when the hidden input has focus.
- As a tag list on a post (`.tags`): a wrapped row of filter chips.
- Hover darkens the border.

A topic appears as a Chip wherever it can be clicked (blog filter, post side column). On Cards
the topics are plain label text, because the whole Card is one link. The Topics page is a Row
list, because it is an index with counts.

### Badge (`.badge`, `.status`)

One pill for small facts: label typography at `--text-micro`, `--r-xs`, 1px border. `.status`
is the same pill coloured by state: `.status-completed` (`--code-add`), `.status-ongoing`
(`--accent`), `.status-dropped` (`--code-del`). The state is also written in the text, never
carried by colour alone.

### Label and Eyebrow (`.label`, `.eyebrow`)

Mono, 13px, uppercase, tracked, secondary colour. `.label` is a caption inside a section.
`.eyebrow` is the line above a page title: a 44px high flex row that may hold a count, a date,
a reading time or a `.link.tap` back link ("← Blog"). Every inner page has one. The arrow of a
back link is drawn (`TextLink back`, the `back` Icon), not typed: the fonts the site ships have
no arrow glyphs, so a typed one comes from whatever font the device falls back to, and in the
mono label it came out as a small dash. It is not underlined and moves 4px left on hover.
When a back link leads to the page the visitor has just come from, it goes back in the
browser's history instead of opening that page again (`src/scripts/back-link.ts`): the list
returns at the scroll position it was left at, and a post's image and title can travel back to
their Card. In every other case (a new tab, a direct address, another page in between, a
modifier key, a browser without the Navigation API) it is an ordinary link.

### Card (`.card`)

A post teaser: image (16:9, `object-fit: cover`, decorative, `alt=""`), then date and reading
time, title, the full description and the topics.

- The title link stretches over the whole Card with a pseudo-element, so the Card is one link
  with one accessible name.
- Hover: the Card lifts 4px with `--elev-1` and a soft accent glow follows the pointer along
  the border (`--mx`, `--my` set on `pointermove`). Only the Card moves; the image does not.
- Keyboard focus: the ring is drawn around the whole Card (`.card:has(a:focus-visible)`), with
  the same lift.
- The description is never truncated. Cards in a row share the tallest height and the topics
  are pinned to the bottom.
- Heading level is a prop: `h2` on the blog list, `h3` on the home page.
- Grid: three columns, two at `58rem` (a last odd Card spans the row, image left), one at
  `40rem`.
- Missing image: the Card keeps the 16:9 slot filled with `--surface`.

### Row list (`.rows`, `.row`)

A flat list of links separated by hairlines, each with a title on the left and a label on the
right. Hover turns the title accent. `.rows-3` flows the list into three columns (Topics), one
at `58rem`.

### Field (`.field`)

A visible `<label>` above an `<input>` or `<textarea>`: `--control` high, `--bw-1` strong
border, `--r-sm`, `--bg` fill.

- Invalid (`aria-invalid="true"` or `:user-invalid`): `--code-del` border and a `.field-error`
  message directly under the control, linked with `aria-describedby`. Focus moves to the first
  invalid control.
- Disabled (inside a disabled fieldset): dashed hairline border, transparent fill, secondary
  label colour. Text stays readable; nothing is faded with opacity.
- The focus ring is the global one.

### Panel (`.picks`, `.now-cat`, `.tweet`, `.form`, `.term`)

Raised blocks share `--surface` (or `--bg` for the terminal), a hairline border and `--r-lg`.
Padding is `--sp-24` for large panels (card body, form) and `--sp-20` for small ones (NOW
cards, frozen posts, terminal body).

### Section heading (`.sec-head`, `.h-rule`)

- `.sec-head`: home page sections. An `h2` in `--text-h2` with a `.more` link on the same
  baseline at the right.
- `.h-rule`: inner page sections (About blocks, CV, and `h2` in prose): `--text-h3` under a
  `--line-strong` rule.

### Toast (`.toast`)

A short message that needs no answer, fixed at the bottom-right corner (bottom-centre on small
screens): a dot, then the text, on `--surface` with a hairline border, `--r-lg` and
`--elev-3`. It is a `role="status"` live region, so screen readers announce each new message
politely. `data-shown` slides it in; without it the Toast is hidden. Tones: `info` (accent dot)
and `warning` (ember dot); a warning with `data-urgent` turns the dot red and pulses it, unless
motion is off. The page that owns the Toast sets its text.

## Site chrome

### Header (`.hd`)

- Sticky, `--hd-h` high, always above content (`--z-header`). Left: the Mark and the Wordmark,
  together one link to the home page with the accessible name "Alessandro Romano, home". Right:
  navigation (Home, About, Blog, Picks, Contact), language links, motion toggle, Theme toggle.
- Solid state (default): `--bg` at `--glass` opacity with a 14px backdrop blur and a hairline
  below. The opacity keeps header text at 7:1 or better over any content scrolling under it.
- Over state (`data-over`): transparent, no border. Only on the home page and the 404 page, and
  only while the page is scrolled less than 8px. As soon as the visitor scrolls, the header
  becomes solid, so content never shows through it.
- Navigation: label typography. The current section has `aria-current="page"` and a 2px accent
  underline; hover only darkens the text. Post pages mark Blog, Issue pages mark Picks, the CV
  marks About.
- Language: "EN" and "IT" links to the same page in the other language, with `lang`,
  `hreflang`, a visually hidden full name ("English", "Italiano") and `aria-current="true"` on
  the active one.
- Motion toggle (`.motion-btn`, `[data-toggle-motion]`): an Icon button labelled "Pause
  animations" with `aria-pressed`. Pressed, it stops both Scenes on their current frame, freezes
  the ticker and the terminal caret, and makes script-driven motion (page transitions, typing)
  instant. One-shot animations (page intros, the sheet, the zoom, the notice, reveals on
  scroll) do not run at all: each has a `:root[data-motion-off]` rule next to it, and the
  attribute is set before the first paint, so a page loaded with motion paused appears in its
  final state. The reading progress bar keeps following the scroll. The choice is stored
  (`localStorage` key `motion`) and restored on the next visit. The button is hidden under
  `prefers-reduced-motion: reduce`, where everything is already still. It exists because motion
  that runs for more than five seconds needs a way to pause it (WCAG 2.2.2).
- Theme toggle: an Icon button showing a sun in light and a moon in dark, labelled "Switch
  between light and dark theme". The new Theme is revealed in a circle growing from the button
  (a view transition lasting `--dur-theme`); without view transitions or with motion off, it
  switches at once.
- Menu (`58rem` and below): navigation and tools move into a panel under the header, opened by
  a secondary Button with `aria-expanded` and `aria-controls`. Its label is "Menu" when closed
  and "Close" when open. Escape closes it and returns focus to the button; a tap outside the
  header closes it; choosing a link closes it; the page behind does not scroll while it is open.

### Skip link (`.skip`)

The first focusable element: a primary Button, off-screen until focused, that moves focus to
`<main id="content" tabindex="-1">`.

### Footer (`.cta`)

A Stage with a curved top edge (a circle of radius `max(160vw, 100rem)` clipped at the top).

- Call to action: the label "Work with me", an `h2` and the primary Button "Let's talk →" to
  the contact page. The Button keeps its content width at every size.
- Bare variant (`.cta-bare`): the Contact page drops the call to action and the rule; the
  footer row starts lower so it clears the curve.
- Footer row, under a hairline inside the content column: copyright and licence link; "(Not a)
  Cookie Policy", which opens the [Notice](#notice); the hint "Do not cross the event horizon",
  preceded by a small glowing dot, which links to an address that does not exist
  (`/event-horizon`) so the visitor lands on the 404 page; the social links.
- Social links: GitHub, X, LinkedIn, Instagram and RSS as 24px glyphs in 44px targets, each with
  an `aria-label`, opening in a new tab. Their glyphs align with the edges of the content column.
- On the 404 page the area behind the curve is `--void`, so the footer rises out of the Scene.

### Progress bar (`.progress`)

On post pages only: a 3px accent bar at the top of the window driven by scroll position
(`animation-timeline: scroll()`). CSS only; browsers without scroll timelines and visitors with
reduced motion do not get it.

## Home

### Hero (`.hero`)

The first screen: the kicker ("Senior Engineering Manager at Mollie · Father of two"), the
three-word title "Insightful. Precise. Human." with the last word in the accent gradient, a
lede, and three actions: "Read the blog →" (primary), "Read my story" (secondary) and "Let's
talk" (link). The cut-out portrait stands on the right, on the Horizon.

- The portrait is `reference/assets/portrait-cutout.webp`, loaded with `fetchpriority="high"`
  and explicit dimensions, with alt text "Alessandro Romano, smiling, arms crossed". It never
  reacts to the pointer. Its fade starts at 1% opacity, not at 0: a browser times the largest
  paint of an element that starts fully transparent at the end of its fade, 1.4 seconds late.
- The Horizon is described in [Motion](#the-horizon). A CSS ring (`.hero-ring`: the arc as a
  thin line with its glow, one gradient on the bottom strip of the hero) stands in its place
  from the first paint, so the horizon is never missing. When the Scene has drawn its first
  frame (`data-live`), band, beams and stars fade in while the ring fades out. Without script,
  or where a worker cannot draw on a canvas, the ring stays.
- The intro (words, kicker, lede, actions, portrait) plays on a fresh load only. When the page
  is reached from another page of the site, the page change is the entrance: the head script
  marks the page (`data-arrived` on the root) and everything is in place from the first frame.
  The 404 page follows the same rule.
- The hero follows the Theme: light ground in the light Theme, Stage in the dark Theme. The
  band of light is equally bright in both.
- At `58rem` the text comes first and the portrait is centred below it, 25.5rem high.
- The lede is at most 33rem wide and never runs under the portrait.

### Ticker (`.ticker`)

One line of short facts about Alessandro in label typography, separated by small rings,
scrolling left in a `--dur-ticker` loop under the hero.

- The list is rendered once in the markup with `aria-label="A few things about me"`; script adds
  three copies marked `aria-hidden="true"` and the track moves by exactly one copy, so there is
  never a gap, up to windows four copies wide.
- It pauses on hover, on keyboard focus and with the motion toggle. With reduced motion the
  copies are hidden and the list wraps, centred and still.
- Both edges fade out with a mask.

### Sections (`.sec`)

Each home section is a `.wrap` with `--sec-pad` vertical padding and a `.sec-head`. Sections
fade and rise slightly as they enter the window (`.rv`, scroll-driven, CSS only).

1. "Latest writing": three Cards and the link "All N posts →".
2. "More than an engineering manager.": the label "About me", a short text, the link "More
   about me →", and four photos in a staggered 2×2 grid (`.snaps`) with mono captions: RPG
   Maker 2000 first, then One Piece, running and speaking.
3. "Weekly picks": the latest Issue's Must read Tier in a [Picks box](#picks-box-picks-tier)
   and the link "Weekly Picks #N →".
4. "Latest commits": the link "All commits on GitHub" and the [Terminal](#terminal-term).

### Terminal (`.term`)

The five latest commits of the site, shown as a terminal window. It is a Stage, so it is dark
in both Themes: a title bar (repository name and branch), the command `git log --oneline -5`
and one line per commit (short hash, message, relative date).

- When it scrolls into view the command is typed character by character, then the lines appear
  one after another. With motion off the finished state is shown at once.
- The caret blinks (`--dur-blink`).
- Every line is a link to its commit on GitHub, as today: the message is a `.tlink` that
  stretches over the whole row (at least 44px high) and opens in a new tab; hover turns the
  message accent with an underline. The section's "All commits on GitHub" link leads to the
  history. Long messages wrap and the date moves under the message at `58rem`.
- If the commits cannot be loaded, the terminal shows the command followed by one line with
  the existing message ("Unable to load latest commits") in `--code-del`.

## Blog

### Page header (`.ph`)

Eyebrow, `h1` in `--text-h1`, an optional lede (`.ph-lede`, at most 42rem) and optional extras.
Used by Blog, Topics, Weekly Picks, Issue and About.

### Blog list

- Eyebrow: the post count ("22 posts"). Title "Blog". Lede "My thoughts on various topics."
- Topic filter (`.chips`): "All" plus the most used topics as Chips with counts, then the link
  "All N topics →" to the Topics page.
- A filtered list is its own URL, as today. Its title is "Posts about “Topic”", the Eyebrow
  shows the filtered count, the lede is dropped and the topic's Chip is selected. There is no
  separate back link; "All" clears the filter.
- The list is a Card grid of every post, newest first, without pagination.
- Empty state (a topic with no posts): the text "No posts found." in place of the grid.

### Topics

Eyebrow with the back link "← Blog", title "Topics", lede, then every topic as a three-column
Row list with its post count, in alphabetical order.

## Post

A 12-column `article.article.wrap`.

- Eyebrow: "← Blog", the date and the reading time.
- Title: `h1` in `--text-h1-long`. Lede (`.art-lede`): the post description, secondary colour.
- Tools (`.art-tools`): small Buttons. "Presentation" (primary) when the post has a deck, then
  the three AI actions "TL;DR", "Key Points" and "Translate to Italian" (or to English on Italian
  pages) as secondary Buttons, each opening the [AI sheet](#ai-sheet-sheet). A fine-print line
  explains that the AI
  runs on the device. Visibility follows today's rules: a button appears only when the browser
  supports its capability, and today's status line, "unsupported" note and "learn more" link
  are kept as fine print under the row.
- Hero image: full width of the text column, `--r-lg`, hairline border, like every other
  content image.
- Body (`.prose`): `--text-prose` at the `--measure`.
  - `h2`: `.h-rule` style. `h3`: `--text-subtitle`. `h4`: `--text-ui`.
  - Lists: square markers in accent for unordered lists, accent numbers for ordered ones.
  - Blockquote: accent bar on the left, `--text-quote`.
  - Inline code: `--tint` fill, `--r-xs`, no wrapping.
  - Code blocks: `--code-bg`, `--r-sm`, a hairline border, horizontal scroll with fading edge
    shadows and a `tab-size` of 2. They follow the Theme; they are not always dark. The block
    is focusable and labelled (`tabindex="0"`, `role="region"`, `aria-label`) so keyboard
    users can scroll it. Fira Code ligatures are on in blocks and inline.
  - Syntax colours are deliberately few and all are Tokens. Use Shiki's CSS-variables theme
    and map it on `.prose pre`: foreground `--ink`; comments and punctuation `--ink-2`;
    keywords `--code-kw`; strings `--code-add`; constants and numbers `--code-del`; everything
    else `--ink`. In a diff, removed lines use `--code-del` and added lines `--code-add`, and
    the `-` and `+` signs stay in the text. The Reference shows these as `.cm`, `.kw`, `.str`,
    `.num`, `.del` and `.add`. Every one of them is 7:1 or better on `--code-bg` in both Themes.
  - Images: full width of the column at most, `--r-lg` with a hairline border; captions
    (`figcaption`) in `--text-xs`, secondary colour.
  - Tables: `--text-sm`, hairline rows, label-style header cells, horizontal scroll inside the
    table when it is wider than the column.
  - `hr`: a hairline.
  - External links get the `.ext` arrow.
- End (`.art-end`): a rule, then a closing line inviting the reader to share the post and to
  write to Alessandro about it (the link opens the contact page with the "Blog Post Feedback"
  reason selected and the post title filled in).
- Side column (`.art-aside`): sticky under the header. "On this page", an ordered list of the
  post's `h2` headings, and the post's topics as Chips. The entry for the section being read
  has `aria-current="location"` and an accent bar. It is computed from heading positions on
  scroll and on load (the last heading above the header line; the last entry when the page is
  scrolled to its end), so it is right after a jump or a reload too. At `58rem` the list is
  hidden and the topics follow the article.
- Navigating from a Card to its post morphs the Card's image and title into the post's hero and
  title, and going back to the list (the back link or the browser's Back) morphs them into
  the Card again when that Card is in view. The image stays opaque while it travels and the
  header keeps its own layer above it. The Card is marked just in time (`data-morph`), so one
  pair of `view-transition-name`s exists at a time: when the page is left, and when a page is
  shown, by a small script in the page head (`pageMorphScript()` in
  `src/scripts/page-morph.ts`) that runs before the first paint. The rest of the page
  cross-fades quickly underneath. The new image fades in over the old one with a plain fade:
  the browser's own cross-fade adds the light of the two images together, which flashes white
  on a bright image.

### Deck (`.deck-exit`)

"Presentation" opens the post's deck in the same tab. A deck is a separate app
([ADR-0012](../adr/0012-slidev-decks-built-as-static-apps.md)), so it carries its own way back:

- A close control in the top right corner (`presentations/global-top.vue`): a 44px round link
  with a drawn cross, labelled "Back to the post" ("Torna al post" in an Italian deck), with
  the hint "(Esc)" in its tooltip. It is a real link to the post, so opening it in a new tab
  works.
- Escape does the same, unless Slidev needs the key: with the overview, a dialog, a text field
  or the drawing tools open, Escape only closes that.
- When the deck was opened from its post, leaving goes back in the browser's history, so the
  post is where it was left and the deck does not pile up in the history. Opened by its
  address, the deck leads to the post's address.
- The control is shown while presenting only: not in the presenter view, the export view, an
  embedded deck, fullscreen or print.
- No page transition runs between a post and its deck: a deck has none of its own, and the
  head script skips the post's.

## Weekly Picks

### Picks box (`.picks`, `.tier`)

One Panel per Tier. The Tier is named by its title ("Must read", "Nice to read", "Bonus") with
a dot before it: filled for Must read, outlined for the others. All Tiers use the same box.

Each Pick (`.pick`) is a row: on the left the source in label typography, with an optional
"via …" credit in `--text-micro` on one line (ellipsis if too long) and, for a paywalled Pick, the
Badge "Paywalled" ("A pagamento"); on the right the title (a `.tlink.ext` that stretches over the row) and Alessandro's
comment (`.pick-note`, at most 42rem). Links inside the comment stay clickable above the
stretched link. At `58rem` the source moves above the title.

### Picks index

Eyebrow "N issues so far", title "Weekly Picks", lede, the link "Subscribe via RSS". Then the
latest Issue in full: an `h2` "Issue #N" linking to its page, its date range, its Tiers and the
disclosure line "AI does the first pass; I read every pick before it goes here." Then "Previous
issues" as a Row list ("Issue #N", date range).

### Issue page

Eyebrow: "← All issues", the date range, an RSS link. Title "Weekly Picks #N". Then the Tiers
with `h2` titles and the disclosure line.

## About

Page header (Eyebrow "About", title, description), then the Landsat banner (a figure with a
caption linking to NASA's tool, full content width), then `.split`: the main column and a
sticky side column with "On this page".

Main column blocks, each under an `.h-rule` heading:

1. Biography: prose with two photo trios (`.trio`). Each photo is a button that opens the
   [Photo zoom](#photo-zoom-zoom); captions are mono. First trio: RPG Maker 2000, the first
   computer, LOGO. Second trio: Pokémon Yellow, One Piece, Final Fantasy.
2. Work experience: one `.job` per role: company logo (a light and a dark version, switched by
   Theme), the period and place on the left, the role, a description and achievements on the
   right. Description and achievements use the same ink. Then the Buttons "View full CV →"
   (primary) and "See more on LinkedIn" (secondary, external). "View full CV" appears once on
   the page.
3. What I'm up to now: a two-column grid of NOW cards (`.now-cat`), each sized to its own
   content, with an emoji and title and a list; an odd last card spans both columns. Past
   quarters sit in a `<details>` list with Status pills.
4. Latest from X: the explanation, the frozen posts as greyscale Panels at full contrast that
   regain colour on hover, the caption, a `<details>` "How it worked", then the Buttons.

There is no numbers block on this page.

## CV

The CV is a page of the site (`.cv`), under About in the navigation.

- Head (`.cv-head`): photo (3:4, `--r-lg`) beside the Eyebrow "Curriculum vitae", the name as
  `h1`, the tagline in `--text-tagline`, role and place, and the actions "Download PDF"
  (primary), "Write me" (secondary, to the contact page with the "Job opportunities" reason),
  LinkedIn and GitHub (external links).
- Body: main column (columns 1–8) with Summary and Work Experience as `.job` rows; side column
  (10–12) with Key Skills, Education and Speaker. Every `h2` uses the `.h-rule` style.
- The side column is sticky and is marked `data-tall-sticky`. A `ResizeObserver` writes its
  height to `--self-h`, and `--stick-top` keeps it under the header when it fits the window,
  or pinned so its lower part stays visible when it is taller than the window. Without script
  it sticks under the header.
- Periods use one format everywhere on the site: "Mar 2025 – Present" (abbreviated month, en
  dash). Single dates are written in full ("June 24, 2026").
- Print (`@media print` in `pages.css`, print Tokens in `theme.css`): white page, near-black
  text, no header, footer, actions or sticky positioning, links without decoration, and no
  page break inside a role or a side section. "Download PDF" is new: it opens the print
  dialog, from which the visitor saves the PDF.

## Contact

Two columns (`.contact`): on the left the Eyebrow "Contact", the title "Let's talk." and a
lede; on the right the form in a Panel.

- Reason: a fieldset of six choice Chips (Consultancy request, Mentoring, Job opportunities,
  Blog Post Feedback, General inquiry, Problems on the website).
- Before a reason is chosen: the helper "Pick a reason first: the form unlocks once you do."
  is shown and the fields are disabled (see Field, disabled).
- Helper (`.helper`): a `--tint` box with a hairline border and `--r-sm` under the Chips, with
  the text for the chosen reason. "Problems on the website" replaces the fields with a primary
  Button "Open GitHub Issue". "Blog Post Feedback" adds the "Blog Post Title" field.
- Fields: Name, Email, Message, then the primary Button "Submit".
- Submitting: the Button is disabled and reads "Submitting...".
- Field error: the control is marked invalid, the message appears under it and focus moves to
  it. Editing the field clears the error.
- Success: the form resets, the status message (`.status-msg`, `role="status"`,
  `tabindex="-1"`) shows "Your message has been sent successfully!" in `--code-add` and
  receives focus.
- Failure that is not about a field: the same status message in `--code-del`; focus stays on
  the Button.
- The submission logic, defences and messages stay as they are (ADR-0001, ADR-0004, ADR-0014).

## 404

`src/pages/404.astro` becomes the 404 Scene (`.lost.stage`), dark in both Themes.

- Centre: a black hole and its disc, ray-traced on a canvas (`.lost-space`). The large Mark
  holds the place until the first frame, and stays when the browser cannot run the simulation.
  The address the visitor asked for is spelled out next to it (`.lost-code`, at most 30
  characters, then an ellipsis) and is swallowed by the black hole.
- Text: the label "Error 404 · signal lost", the `h1` "This page crossed the event horizon."
  (`--text-h1-scene`), a short explanation, and the Buttons "Take me home →" (primary) and "Read
  the blog" (secondary).
- Below the Buttons, the line "Last signal from" shows the whole address with its letters
  drifting apart and fading towards the end, as if stretched. If it does not fit, it is cut
  off at the edge.
- The animation is described in [Motion](#the-404-scene).
- A warning Toast reports how hungry the black hole is getting (see [Motion](#the-404-scene)).
  When everything has been swallowed, a single line in the middle of the screen says so and
  links back home.
- The address comes from the request URL (path only, no query string). It is inserted as text,
  never as HTML. A screen reader gets the plain address once (`.sr`); both animated copies
  are hidden from assistive technology.
- The page keeps status 404 and is not indexed.

## Away page

What a visitor sees while the app does not answer: a deploy that restarts it, or an outage
([ADR-0023](../adr/0023-nginx-shows-an-away-page-while-the-app-is-down.md)). nginx serves it,
so it is one self-contained file per language in `nginx/away/`, written by
`npm run build:away` from `src/components/away/`. It has no header and no footer: every link
would lead to a page that is also down.

- Centre: the Mark, large (`--away-mark-w`), with a small light in orbit around it
  (`.away-probe`). The light is bright and large on the near side, dims and shrinks on the far
  side, and passes behind the black hole. The Mark's glow breathes slowly.
- Text: the label "Status 503 · signal delayed", the `h1` "The site is on the far side of its
  orbit." (`--text-h1-scene`), and a short explanation that says it is usually a new version
  and that the page will bring the visitor in on its own.
- Retry: a line counts down to the next attempt ("Listening again in 5 s"), a thin bar fills
  over the same time (`.away-fuse`, `--dur-away-retry`), and the primary Button "Try now" tries
  at once. An attempt asks for the same address; when the answer is below 500 the page
  reloads. Without JavaScript the page reloads itself every 10 seconds.
- Both Themes follow the system setting. There is no theme switch: the stored choice lives
  with the app.
- Only the display font is loaded (`/away/fraunces.woff2`, served by nginx). Body and label
  fall back to the system fonts of their Tokens.
- With reduced motion the light rests on the near side, the Mark is still and the bar is
  hidden; the countdown text stays.
- The page is answered with status 503 and `Retry-After`, is not indexed, and is shown only
  to page visits (`GET` or `HEAD` that accept HTML). Every other request gets a bare 503.

## Overlays

### AI sheet (`.sheet`)

A `<dialog>` opened with `showModal()`, anchored to the bottom of the window, up to 44rem wide
and 80% of the window high: a title (the action's name), a close Icon button, the answer and a
fine-print line. The answer area is `aria-live="polite"` and fills as the model streams; with
motion off the text appears without the streaming effect. Closing returns focus to the Button
that opened it.

### Photo zoom (`.zoom`)

A `<dialog>` with the photo as large as fits (`88vw`, at most `--wrap`, at most 82% of the
window height), its caption below and a close Icon button at the top-right corner. It is a
Stage and uses `--scrim-deep`, so caption and focus ring keep their contrast on any photo.

### Notice (`.notice`)

The "This is NOT a cookie banner" text: a non-modal panel (`role="dialog"`, labelled by its
title) fixed at the bottom-left, using the Theme's surface like the sheet. It opens from the
footer link, focus moves to its close button, Escape or the button closes it and focus returns
to the footer link. On small screens it takes at most 60% of the window height and scrolls
inside. It keeps today's rules for showing by itself (on the home page, after a short delay,
until the visitor dismisses it once) and does not take focus when it does.

### Shared rules

- Dialog backdrops use `--scrim`: a frosted veil of the page colour in the light Theme, a deep
  violet veil in the dark Theme, both with a 4px blur.
- A click on the backdrop closes a dialog. Escape closes it. Focus stays inside while it is
  open and returns to the opener afterwards. `<dialog>` gives the last two for free; keep them.

## Motion

Everything that moves respects three switches: `prefers-reduced-motion: reduce`, the motion
toggle, and visibility (a hidden tab or an off-screen Scene does no work). With reduced motion
all CSS animations and transitions are cut to `--dur-none`.

| Element | Trigger | What happens | Duration | Easing |
| --- | --- | --- | --- | --- |
| Hero title | Fresh page load | Each word rises from below its own line, one after another | `--dur-hero`, `--stagger` apart | `--ease` |
| Kicker, lede, hero actions | Fresh page load | Fade and rise 1rem, staggered after the words | `--dur-hero` | `--ease` |
| Portrait | Fresh page load | Fades in while rising 2.5rem | `--dur-intro` | `--ease` |
| Horizon | The Scene's first frame is ready | Band, beams and stars fade in ("ignite") while the first-paint ring fades out | `--dur-ignite` | `--ease` |
| Sections (`.rv`) | Entering the window | Fade and rise, tied to scroll position | Scroll-driven | Linear |
| Ticker | Always | Scrolls left by one copy, loops | `--dur-ticker` | Linear |
| Terminal | Scrolled into view | Command typed, then lines appear `--stagger` apart | About 40–80ms a character | `--ease` for lines |
| Caret | Always | Blinks | `--dur-blink` | Steps |
| Buttons, links, chips, cards | Hover, focus | Colour, border, lift | `--dur` (`--dur-fast` for underlines) | `--ease` |
| Theme change | Toggle | Circular reveal from the button | `--dur-theme` | `--ease` |
| Page change | Navigation | Cross-fade; a post's image and title travel between the Card and the post | `--dur` for the cross-fade, `--dur-slow` for the travel | `--ease`; `--ease-move` for the travel, which starts and lands slowly so the eye can follow it |
| Sheet, zoom, notice | Open | Slide up, scale in, fade up | `--dur-slow`, `--dur`, `--dur-slow` | `--ease` |
| Progress bar | Scroll | Grows with reading position | Scroll-driven | Linear |
| 404 Scene | Page load | See below | About 8 seconds for the address, then 75 seconds for the page | |

### The Horizon

Source: `reference/src/js/scene-horizon.js`. Two canvases at the bottom of the hero: the band
(a thick arc of light with a hot core, warm body, orange edge and violet haze, following a
circle of radius `--hz-r` centred at `--hz-cx`, `--hz-cy`) and the beams (short streaks moving
along the arc, denser and faster near the centre, sparse far away). The stars are dots in an
SVG, scattered once. In the light Theme a warm glow under the band replaces the stars.

- Both canvases are drawn by a worker (`src/scenes/horizon/worker.ts`), never on the page's
  own thread: the page measures the hero, reads the Tokens and sends a blueprint; the worker
  draws the band once and the beams on every frame (ADR-0018). The page keeps scrolling,
  typing and animating at full rate while the band is being drawn.
- The worker starts once the portrait has been painted, so it never competes with the first
  paint. Until its first frame is ready, the first-paint ring of the [Hero](#hero-hero) shows
  the horizon.
- Colours come from the `--tone-*` Tokens, read again whenever the Theme changes.
- Each canvas has a pixel budget and a load guard (ADR-0018).
- Reduced motion shows one still frame. The motion toggle freezes the current frame.
- Port it as TypeScript modules with pure geometry functions under test, each function within
  the complexity gate, mounted from the hero component by a small script.

### The 404 Scene

Source: `src/scenes/lost/`. The Reference (`reference/src/js/scene-lost.js`) shows an earlier,
drawn version; the site simulates the hole instead (ADR-0019).

A black hole with a thin disc of glowing gas, seen from just above the plane of the disc and
tilted like the Mark. The picture is computed, not drawn: every pixel follows a light ray
through the curved space around the hole. So the far side of the disc appears lifted over the
top, its underside appears below, a thin ring of light circles the shadow, and the side of
the disc turning towards the viewer is the bright one. The stars behind are bent around the
hole: stretched into arcs near it, with a second, tiny image of each close to the shadow. The
disc turns and the sky drifts slowly.

After 0.8 seconds the characters of the requested address let go one by one, the last
character first, 70ms apart. Each becomes a piece of the simulation: it spirals in, is drawn
out into a thread, winds around the hole, reddens and fades at the horizon. Its mirror image
shows on the other side of the hole, close to the shadow. The disc flares briefly when a piece
is swallowed.

- "Replay" in the Reference's bar restarts it; the site has no such control.
- Reduced motion shows one still frame of the simulation without the falling address; the
  address remains in the "Last signal from" line.
- The motion toggle shows the same still frame; resuming replays the fall.
- Colours come from the `--tone-*` Tokens. The Scene is dark in both Themes.
- The Scene has a pixel budget and gives up pixels when frames arrive late (ADR-0019). It
  stops when the tab is hidden.
- Without WebGL 2, or when it would run in software, the Mark stays and nothing moves.

**Staying too long.** The longer the visitor stays, the closer the view comes to the hole, so
it grows and the page is pulled in; after 75 seconds of visible time (the clock stops while
the tab is hidden) everything is gone. An element first trembles, leans towards the hole and
is stretched along the line to it. Then it is torn off the page and falls like the address
did, nearest first, between 20 and 60 seconds: the header, the text word by word, the Buttons
and the footer. "Take me home" always goes last, at 66 seconds. The later a piece goes, the
closer the hole and the faster the fall. A warning Toast appears at 4 s and grows more urgent
at 24, 45 and 61 s; from 55 s the screen fades to black. The pause control is never pulled in:
pausing puts the page back together, and resuming starts the 75 seconds again. Reduced motion
shows none of this. On small or touch screens the Scene stays lighter: half the canvas pixels,
coarser pieces, and the text is pulled in whole paragraphs instead of word by word.

## Accessibility

The finish line is zero axe violations for WCAG 2.2 A, AA and the AAA rules axe covers, on
every page, in both Themes, at 1280 and 390 wide, and a Lighthouse accessibility score of 100.

- Contrast: body and secondary text are 7:1 or better on `--bg` and `--surface` in both Themes
  and inside the Stage. Nothing readable is dimmed with opacity.
- Focus: one ring everywhere, 3px `--accent` with a 3px offset (gold inside a Stage). Cards
  show it around the whole Card.
- Targets: every stand-alone control is at least 44×44. Inline links in sentences are exempt.
- Headings: one `h1` per page, no skipped levels. Components that appear at different depths
  take their heading level as a prop.
- Landmarks: `header`, `nav` (labelled "Main"), `main`, `footer`, and `nav` elements labelled
  "Topics", "Elsewhere" and "On this page".
- Language: `lang` on `<html>`, and on any passage in the other language (the frozen X posts
  are Italian).
- Motion: see the three switches above. Nothing flashes.
- Names: icon-only controls have an `aria-label`; decorative images and glyphs are hidden from
  assistive technology; two links with the same name go to the same place.
- Keyboard: everything works without a pointer. Escape closes the menu, the notice and the
  dialogs and returns focus to what opened them.

## Assets

| File in `reference/assets/` | Use |
| --- | --- |
| `favicon.svg`, `favicon.ico`, `favicon-32x32.png`, `favicon-16x16.png` | The Mark on a dark rounded tile. Replaces the current favicon set. |
| `apple-touch-icon.png` | 180×180, the same tile, square. |
| `og-card.jpg` | 1200×630 default social image: the dark hero with the Mark, the Wordmark, the tagline and the portrait. Replaces `src/assets/alepro.png` as the fallback image. |
| `portrait-cutout.webp` | The hero portrait with a transparent background, 1203×1830. Served through Astro's image pipeline at the sizes the hero needs. |
| `portrait.jpg` | The same photo with its background, for the CV and structured data. |
| `../src/mark.svg`, `../src/mark-full.svg` | The Mark for the header and the large one for the 404 Scene. Inline SVG using `--mk-*` Tokens. |
| `../src/wordmark.svg` | The Wordmark as outlines, `fill="currentColor"`. |

Fonts are self-hosted from the `@fontsource-variable` packages already in `package.json`:
Fraunces with the optical size axis (the display look depends on it), Nunito Sans and Fira
Code. Preload the two files the first screen needs, and give each family a metric-adjusted
fallback so text does not shift when the font arrives. The Wordmark is outlined so the italic
Fraunces file is not needed on most pages.

## Wording

New interface text. The Italian is a proposal for Alessandro to confirm before the merge.

| English | Italian |
| --- | --- |
| Skip to content | Vai al contenuto |
| Menu / Close | Menu / Chiudi |
| Pause animations | Metti in pausa le animazioni |
| Switch between light and dark theme | Passa dal tema chiaro a quello scuro |
| Senior Engineering Manager at Mollie · Father of two | Senior Engineering Manager in Mollie · Papà di due bambini |
| Insightful. Precise. Human. | Perspicace. Preciso. Umano. |
| Read the blog | Leggi il blog |
| Read my story | Leggi la mia storia |
| Let's talk | Parliamone |
| A few things about me | Qualche cosa su di me |
| All N posts / All N topics | Tutti i N post / Tutti i N argomenti |
| About me / More about me | Chi sono / Scopri di più su di me |
| Work with me | Lavora con me |
| Do not cross the event horizon | Non oltrepassare l'orizzonte degli eventi |
| N posts / N min read | N post / N min di lettura |
| Posts about “Topic” | Post su “Topic” |
| On this page | In questa pagina |
| N issues so far / Issue #N / Previous issues / All issues | N numeri finora / Numero #N / Numeri precedenti / Tutti i numeri |
| Curriculum vitae / Download PDF / Write me | Curriculum vitae / Scarica il PDF / Scrivimi |
| Pick a reason first: the form unlocks once you do. | Scegli prima un motivo: il modulo si sblocca subito dopo. |
| Error 404 · signal lost | Errore 404 · segnale perso |
| This page crossed the event horizon. | Questa pagina ha oltrepassato l'orizzonte degli eventi. |
| Nothing comes back out of a black hole, not even light, so the page you asked for can't be found any more. Everything on this side is still safe. | Da un buco nero non torna indietro niente, nemmeno la luce: la pagina che cercavi non si può più trovare. Da questa parte è ancora tutto al sicuro. |
| Take me home | Portami alla home |
| Last signal from | Ultimo segnale da |
