# nginx shows an away page while the app is down

Since ADR-0020 nginx stays up while a deploy recreates the app. For those seconds, and for
as long as an outage lasts, a visitor got nginx's own "502 Bad Gateway": white, unbranded,
and with nothing to tell them the site would be back.

## Decisions

- **nginx answers a page visit with the away page.** When the app answers 502, 503 or 504
  to a `GET` or `HEAD` that accepts HTML, nginx serves `nginx/away/en.html`, or `it.html`
  under `/it/`. Every other request (the analytics beacon, a form, an image) gets a bare
  503: a page of HTML would be noise there.
- **The answer is a 503 with `Retry-After`, and is not indexed.** A crawler or a link preview
  that arrives during a deploy must read "temporary", not a page about orbits.
- **The page brings the visitor in on its own.** Every 5 seconds it asks for the address the
  visitor wanted and reloads when the answer is below 500. A deploy is over before most
  people would think of reloading.
- **The page is generated, and the generated files are committed.** nginx can only serve
  what the server has after `git reset`, and the page cannot load the site's stylesheet,
  which comes from the app. `npm run build:away` writes each file from the same sources
  the site uses: the Tokens it needs from `theme.css` in both Themes, the Button
  Primitive's own stylesheet, the Mark, the texts in `strings.ts` and the script in
  `src/scripts/away.ts`. ADR-0017 holds: no value is written twice. A test fails when the
  committed files differ from what the sources give.
- **The script is TypeScript without a type annotation.** It is copied into the page as
  text, so it must also be valid JavaScript. That keeps it type-checked and tested like
  every other client script without a bundler in the generator; a test runs the copied text
  through the JavaScript parser.
- **Only the display font travels with the page, as a copy of its own.** Fraunces makes the
  title; it is one file nginx serves at `/away/fraunces.woff2`. The generator does not copy it
  from the font package: it did at first, and the first Dependabot update of
  `@fontsource-variable/fraunces` failed the stale-files test, which blocks the automatic
  merge. A patch release of a font changes nothing anyone would see on this page. Body and label use the system fonts their Tokens
  already fall back to.
- **The infra smoke test proves it.** Its stack has no app, which is exactly the situation:
  it fails unless a visit to `/` and to `/it/blog` gets the page in the right language with
  a 503 and `Retry-After`, and a call that does not accept HTML gets a bare 503.
- **`nginx/away` is part of nginx's config hash** (ADR-0020), so a changed page recreates
  nginx once and an unchanged one never does.
