# Presentations are Slidev decks built as static apps

A blog post can have a talk deck at `/posts/<slug>/present/`. Until now, decks were Markdown in
a content collection, rendered by an Astro page with reveal.js. Each visual effect (a focused
agenda, highlights, code steps) was custom CSS and JS in `PresentationMode.astro`. Slidev does
all of that itself: clicks, `v-mark`, code line steps, Vue components, presenter mode and
drawing. So decks now live in `presentations/` as Slidev Markdown.

## Decisions

- **Each deck is a static app built next to the site.** `npm run build:slides`
  (`scripts/slides/build-cli.ts`) runs `slidev build` for every `presentations/*.md`. It writes
  each one to `dist/client/posts/<slug>/present/`, which the Astro Node server already serves
  as static files. No runtime code renders slides, and no extra route exists. Decks use
  `routerMode: hash` so a single `index.html` handles every slide URL. Italian decks would go
  under `/it/posts/<slug>/present/`. The URL rule lives in `src/utils/deck-url.ts`.
- **A deck leads back to its post.** It opens in the same tab and is not a page of the site,
  so it has no header to leave by. `presentations/global-top.vue`, a Slidev layer shared by
  every deck, adds a close control and the Escape key; the post's address is derived from the
  deck's own (`postUrlOfDeck`). Opening decks in a new tab was the alternative: it needs no
  code, but it leaves a stray tab behind on a phone and takes the choice away from the
  visitor, who can still open any link in a new tab.
- **The deck file is the single source of truth.** Its headmatter carries `title`,
  `blogPostSlug` and `language` next to Slidev's own options. The `presentations` collection's
  inline loader reads that headmatter (`src/utils/decks.ts`) to decide whether a blog post
  shows the Presentation button. The loader parses YAML, which is a dev dependency.
  It is only imported at build time, never from runtime code: `presentations.ts` and
  `deck-url.ts` stay free of it.
- **PDF comes from the browser, not from a build step.** `browserExporter: true` adds an export
  page (`#/export`), reachable from the deck's toolbar, with a PDF button that opens the
  browser's print dialog. Building PDFs in CI would need Playwright and Chromium in the image build
  for a file that goes stale with every edit. Printing works in Chrome and Firefox; Safari's
  print engine ignores the page size.
- **Assets are bundled per deck.** Images sit in `presentations/assets/<deck>/` and are
  referenced with relative paths, so Vite fingerprints them into each deck's output. Slidev
  turns absolute URLs into imports, so `public/` paths do not work. `preloadImages: false`
  stops Slidev from preloading raw source paths that only exist before bundling.
- **No third-party requests.** Fonts come from `@fontsource-variable/*` with
  `fonts.provider: none`, matching the site's privacy stance (ADR-0005): a deck loads nothing
  from Google or a CDN.
- **Decks sit outside the client bundle budget.** `check-bundle-budget.mjs` measures
  `dist/client/_astro/`, the site's own JS. A deck is a separate app that only loads on its
  own URL, so its size does not affect any blog page.
