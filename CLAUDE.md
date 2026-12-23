# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build, Lint & Test Commands
- **Development**: `npm run dev`
- **Build**: `npm run build` (runs TypeScript check + Astro build + `build:slides`)
- **Away page**: `npm run build:away` after changing `src/components/away/`, `src/scripts/away.ts`, the Button Primitive, the Mark or a Token the page uses (writes `nginx/away/`, which nginx serves while the app is down; a test fails when the files are stale, [ADR-0023](docs/adr/0023-nginx-shows-an-away-page-while-the-app-is-down.md))
- **Slides**: `npm run slides -- presentations/<deck>.md` (Slidev dev server with hot reload); `npm run build:slides` builds every deck into `dist/client`
- **TypeScript Check**: `npm run typecheck` (TypeScript 7.1 `tsc` + `@astrojs/ts-content-mapper` for `.astro` files; replaces `astro check`, which does not support TypeScript 7)
- **Test All**: `npm test`
- **Test Single File**: `npx vitest run src/path/to/file.test.ts`
- **Test Watch Mode**: `npm run test:watch`
- **Smoke test**: `npm run smoke` after `npm run build` (boots `dist/` as production does, requests the EN/IT pages and feeds, fails on any non-200 or `[WARN]`/`[ERROR]` in the server log; CI runs it from a clean content cache, so `rm -rf .astro node_modules/.astro` first to match)
- **Image smoke test**: `npm run smoke:image` after `docker build -t aleromano.com:smoke .` (runs the container as production does, requests the same routes as `npm run smoke`, fails on any non-200, on `[WARN]`/`[ERROR]` in the container log, or when the container's Node major is not the Dockerfile's; CI job `image-smoke`)
- **Infra smoke test**: `npm run smoke:infra` (needs Docker and the free port 18443; boots nginx and the monitoring stack from the production compose files with a throwaway certificate, fails unless nginx negotiates `X25519MLKEM768`, Grafana's provisioning loads and every Prometheus target is up; CI job `infra-smoke`, [ADR-0013](docs/adr/0013-pinned-infrastructure-images-proven-by-an-infra-smoke-test.md))
- **Post-quantum check**: `npm run check:pq` (probes production: HTTPS must negotiate `X25519MLKEM768` and SSH must offer `mlkem768x25519-sha256`; the Monday workflow `pq-check.yml` runs it, [ADR-0015](docs/adr/0015-updates-arrive-without-anyone-starting-them.md))
- **Docker Dev**: `npm run docker:dev`
- **Deploy**: no local deploy script; pushing to `main` runs `.github/workflows/deploy.yml` (checks → image pushed to GHCR → SSH deploy to the Hetzner VPS)
- **Observability local testing**: `npm run docker:dev:obs` 
- **Complexity gate**: `npm run complexity` (needs the [`cccc`](https://github.com/moznion/cccc) binary on `PATH` — grab a release binary or `cargo install cccc-cli`)
- **Comment ratchet**: `npm run lint:comments` (`-- --list [pathspec…]` lists remaining comments, `-- --update` locks in removals)
- **Design system gate**: `npx vitest run src/design-system.test.ts` (part of `npm test`; names the file and the declaration of every raw visual value)
- **Weekly Picks**: `node scripts/picks/collect-cli.ts` gathers the week's candidates into `.picks-run/`, `node scripts/picks/agent-cli.ts select` runs Claude on the `weekly-picks` skill in the CI sandbox, `node scripts/picks/validate-cli.ts` checks the draft (on rejection, `agent-cli.ts fix` gets one repair attempt); the Tuesday workflow `.github/workflows/weekly-picks.yml` chains them, and `weekly-picks-polish.yml` runs `agent-cli.ts polish <slug>` after each of Alessandro's pushes to a review branch ([ADR-0011](docs/adr/0011-weekly-picks-from-public-feeds-approved-by-merge.md))

## Complexity gate (must pass)

Before considering any change done, run `npm run complexity` and make sure it passes. [`cccc.toml`](cccc.toml) caps every function at **cognitive ≤ 40 and cyclomatic ≤ 40**; CI fails otherwise. If a function exceeds a limit, refactor it (extract well-named helpers, early returns, lookup tables) — never raise the thresholds or add excludes to get green. `cccc` does not parse `.astro` files, so keep non-trivial logic in `.ts` modules where it is both tested and measured.

## No code comments (must pass)

Code carries no comments ([ADR-0003](docs/adr/0003-no-code-comments.md)). Express intent with names, types and tests; record a non-obvious *why* as an ADR in `docs/adr/`; file a GitHub issue for any workaround. `npm run lint:comments` enforces this as a ratchet against [`scripts/lint-comments/baseline.json`](scripts/lint-comments/baseline.json), and CI fails if any file gains a comment. After removing legacy comments, run `npm run lint:comments -- --update` and commit the baseline. Compiler directives (`/// <reference>`, `@ts-expect-error`) are not comments and are allowed.

## Design system (must pass)

Every visual value is a Token and every repeated element is a Primitive ([ADR-0017](docs/adr/0017-raw-visual-values-live-only-in-the-token-file.md); the vocabulary is in the Design section of [`CONTEXT.md`](CONTEXT.md)). [`src/design-system.test.ts`](src/design-system.test.ts) enforces it over `src/` and the decks in `presentations/`, with no list of exceptions: it fails on a colour, font, size, spacing, radius, border width, shadow, duration or layer number written outside [`src/styles/theme.css`](src/styles/theme.css), and on a breakpoint outside the closed list.

- A value with no Token: add the Token to `theme.css`, in both Themes when it is a colour (the two dark blocks must stay identical). Never write the raw value in a component.
- An element with no Primitive: add it, or a variant, in `src/components/ui/` and add it to the showcase at `/admin/ui` (`src/components/admin/PrimitiveSamples.astro`). Never restyle a Primitive from a page.
- The approved design is frozen in [`docs/design/`](docs/design/README.md): the Reference decides how something looks, [`components.md`](docs/design/components.md) how it behaves. Check a visual change in both Themes at 1280×800 and 390×844, with motion on and with reduced motion.
- Canvas Scenes read their colours from Tokens and draw on a pixel budget ([ADR-0018](docs/adr/0018-animated-scenes-draw-on-a-pixel-budget.md)).

## Architecture

**Astro 7 SSR** app deployed as a standalone Node.js server inside Docker on Hetzner VPS, behind nginx. Output mode is `server` (not static), so there is no static pre-rendering by default — add `export const prerender = true` only for pages that genuinely don't need server execution.

**Runtime entry point**: `node --import=./observability/otel/node-register.mjs ./dist/server/entry.mjs` — OpenTelemetry is auto-instrumented at startup.

### Enforced architecture rules

Several conventions below are not just guidance — they are **mechanically enforced** by architectural fitness functions in [`src/architecture.test.ts`](src/architecture.test.ts), which fail the build (and CI) on violation. That test is the source of truth for the exact rule; the prose here explains the intent. Currently enforced:

- Components must not import from `pages/` (pages depend on components, not the reverse).
- `better-sqlite3` may only be imported inside `src/utils/database/` (the DB driver stays encapsulated behind the connection / cache layer).
- `src/utils/` is a leaf layer — it must not import from `components/` or `pages/`.
- Every Italian page under `src/pages/it/` delegates to a `Base*` shell from `src/components/pages/`.
- `src/middleware.ts` guards the `/admin` route prefix — a structural canary in `architecture.test.ts` plus behavioural auth tests in [`src/middleware.test.ts`](src/middleware.test.ts) (401 without/with-wrong credentials, fails closed when unconfigured).
- Workflows triggered by pull requests carry no `paths`/`paths-ignore` filter (a filtered workflow never reports its required check, so the PR waits forever); skip work inside the job instead.
- Jobs on self-hosted runners read no secrets and sit in workflows no pull request can trigger (the repo is public; the Weekly Picks `collect` job runs at home).
- Every workflow's `node-version` is the Node major of the Dockerfile's base image, so tests run on the runtime production ships.
- Raw `<button>`, `<dialog>`, `<input>`, `<textarea>` and `<select>` elements appear only in `src/components/ui/`; everything else composes Primitives.
- Pages under `src/pages/` carry no `<style>` block; styles live next to components and use Tokens.
- The deploy never runs `down`, and every config file a production service mounts from the repository is hashed into that service's `config-sha` label, so `up -d` recreates exactly what changed ([ADR-0020](docs/adr/0020-the-deploy-recreates-only-what-changed.md)). A new mount needs its `*_CONFIG_SHA` line in `deploy.yml`.

When you change one of these intentionally, update the test first — it's the gate.

### Where things live
- `src/styles/`: `theme.css` (every Token), `base.css`, `prose.css` and `index.css`, which imports each component stylesheet.
- `src/components/ui/`: the Primitives (`Button`, `TextLink`, `Chip`, `Card`, `Field`, `Dialog`, `DataTable`, …), each with its `.css` file.
- `src/components/pages/`: the `Base*` page shells shared by the English and Italian routes.
- `src/components/<area>/` (`chrome`, `home`, `posts`, `picks`, `about`, `cv`, `contact`, `lost`, `away`, `overlays`, `admin`): the sections of one area, with their `strings.ts` (English and Italian texts) and content modules.
- `src/scenes/`: the canvas Scenes (the Horizon and the 404 Scene) and the geometry of the Mark.
- `src/scripts/`: client behaviour as TypeScript modules; an `.astro` file only imports one and starts it.

Content that changes by hand: each role on the CV is a Markdown file in `src/content/cv/` (see *Content Collections*); the CV's summary, skills, studies and talks are in `src/components/cv/profile.ts`; the roles told on About are in `src/components/about/experience.ts`; the NOW section is in `src/components/about/now.ts` (use `/update-now`).

### i18n Routing
Configured with `prefixDefaultLocale: false` and `strategy: prefix-other-locales`:
- English (default): `/blog`, `/posts/my-post`, `/about`
- Italian: `/it/blog`, `/it/posts/my-post`, `/it/about`

Content collection IDs follow `{lang}/slug` format (e.g. `en/my-post`, `it/my-post`). When building `getStaticPaths()` for blog posts, the ID must be split to extract language and slug separately for correct URL generation. Italian pages live under `src/pages/it/` and delegate to `Base*` components from `src/components/pages/` (enforced — see *Enforced architecture rules*).

### Content Collections
Blog posts in `src/content/blog/{en|it}/` and Weekly Picks issues as YAML in `src/content/picks/` (schema in `src/utils/picks/schema.ts`, shared with the draft validator). The CV's roles are Markdown files in `src/content/cv/`, one per role, named `<from>-<company>-<role>.md` with `role`, `place`, `from` and `to` in the frontmatter (schema in `src/utils/cv.ts`; leave `to` out for the current role) and the description as the body; the page lists them newest first. Schema defined with Zod in `src/content.config.ts`. Presentations are [Slidev](https://sli.dev) decks in `presentations/*.md` ([ADR-0012](docs/adr/0012-slidev-decks-built-as-static-apps.md)): `npm run build:slides` builds each one as a static app into `dist/client/posts/<blogPostSlug>/present/`, and the `presentations` collection reads their headmatter (`blogPostSlug`, `language`) so the blog post shows a Presentation button. Images go in `presentations/assets/<deck>/` with relative paths.

### Database
SQLite via `better-sqlite3` through a single shared connection in `src/utils/database/connection.ts` ([ADR-0006](docs/adr/0006-sqlite-single-connection-and-in-code-migrations.md)) (driver import is confined to `src/utils/database/` — enforced). Used for:
- **Caching**: API responses (Twitter feed, GitHub commits) with a per-source TTL (the `CACHE_TTL` constants in `src/utils/twitter/twitter.ts` and `src/utils/github.ts`)
- **Analytics**: Custom hit tracking with IP geolocation from a GeoLite2 Country database downloaded at runtime (`src/utils/geoip-database.ts`, [ADR-0005](docs/adr/0005-privacy-first-self-hosted-analytics.md))

In tests, the DB is replaced with an in-memory instance via `vitest.setup.ts`.

### Testing
Vitest with MSW (Mock Service Worker) for HTTP interception. `vitest.setup.ts` starts the MSW server and configures an in-memory SQLite DB before tests run. Handlers reset between tests. Test files live next to the code they test with a `.test.ts` suffix.

Client scripts are tested without a browser: `openPage(html)` from `src/mocks/page.ts` builds a linkedom page and stubs what linkedom lacks (storage, focus, dialogs, observers, a window that fires events). A script that reads the DOM when it is imported is imported inside the test, after `openPage`.

### Admin Routes
`src/middleware.ts` protects `/admin/*` with HTTP Basic Auth using timing-safe comparison (the `/admin` guard is enforced). Credentials come from `ADMIN_USER` / `ADMIN_PASS` env vars.

## Code Style
- **TypeScript**: Strict mode (extends `astro/tsconfigs/strict`)
- **CSS**: Tokens from `src/styles/theme.css` only (see *Design system*); a component's styles go in a `.css` file next to it, imported by `src/styles/index.css`
- **Components**: PascalCase `.astro` files; page-level reusable shells go in `src/components/pages/`; logic goes in `.ts` modules, not in `.astro` files
- **i18n**: Use utilities in `src/utils/i18n.ts`; types in `src/types/i18n.ts` (`SupportedLanguage`, `LocalizedContent<T>`); every text a visitor reads exists in English and Italian, in the area's `strings.ts`
- **Imports**: Group by type (framework → components → utils)

## Agent skills

### Issue tracker

Issues are tracked on GitHub (`aleromano92/aleromano.com`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage labels are used as-is (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
