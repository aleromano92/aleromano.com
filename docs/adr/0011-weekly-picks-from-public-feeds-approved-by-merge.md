# Weekly Picks come from public feeds and are approved by merging

Weekly Picks is a public reading list: each week, the articles from Alessandro's tech
newsletters that he thinks engineering leaders should read. He signs every issue, so an AI
may shortlist but never publish. A Tuesday workflow (`.github/workflows/weekly-picks.yml`)
opens a PR with a draft, and merging it is the approval.

## Decisions

- **Sources are public feeds, never the mailbox.** All subscriptions are readable without
  logging in (RSS, sitemaps, Software Lead Weekly's web archive). The Hotmail inbox would
  need OAuth2 with a rotating refresh token (Outlook.com dropped password IMAP in 2024).
  It is also the spam bin, so an agent allowed to delete mail would be reading untrusted
  content. Subscribers' tracking links are avoided too.
- **Collecting is deterministic code; only selection is AI.** `scripts/picks/` fetches the
  week's candidates, cleans URLs, dedupes and extracts text. An unreachable source goes in
  the PR body and a workflow warning. It is never silently skipped, and it does not fail
  the run.
- **Collecting runs at home; everything else on GitHub.** Cloudflare challenges
  `*.substack.com` from GitHub-hosted runners: every user agent got `403` with
  `cf-mitigated: challenge`, while the home line got `200`. So the `collect` job runs on a
  self-hosted runner, `picks-home`, an LXC on the home server (see cloudio). It hands
  `.picks-run/` to the `draft` job as an artifact. The repo is public, so that job gets no
  secrets, and its workflow cannot be triggered by a pull request (architecture rule R7).
  Claude and both tokens stay on GitHub-hosted runners. If the home runner is down, a
  manual run with `collect_on: github` still works, without the Substack feeds.
- **Stagista starts the run; GitHub's cron is the fallback.** GitHub delays this repo's
  scheduled runs by 5 to 11 hours, and it never fired the first Tuesday one at all. A
  systemd timer on stagista (cloudio) calls `gh workflow run` on Tuesdays at 06:17 Rome
  time, and catches up after downtime. Every week gets one draft: a run stops at the
  `guard` job when the week already has a Weekly Picks PR, open or closed. A late cron
  therefore cannot overwrite a draft under review. A manual run with `redraft: true`
  replaces it on purpose.
- **Weeks run Tuesday→Monday**, named after the Monday's ISO week (`2026-w49`). Fixed weeks
  never overlap, so a manual run and the cron cannot propose the same days twice.
- **The agent is boxed in.** It gets Read/Write/Edit only, in `dontAsk` mode. It may write
  only the issue file and the PR digest, and has no shell, no web access and no git
  credentials (checkout does not persist them). After it runs, a deterministic validator
  checks the draft before any PR exists:
  - every link must be a collected candidate;
  - the bonus must come from the bonus pool, the tiers from subscriptions;
  - the issue number and dates must match the run;
  - nothing may look like a token.
- **A rejected draft gets one repair attempt.** The validator writes its errors to
  `.picks-run/validation-errors.md`, and Claude runs again in the same sandbox to fix them.
  If the second draft is rejected too, the run fails and no PR is opened. The first real run
  failed on an unquoted title containing `: `. The second pass costs about 20 seconds, while
  a failed run costs a week's issue.
- **The PR is opened with `AUTOMERGE_TOKEN`**, because a PR opened by `GITHUB_TOKEN` does
  not trigger CI, and the Actions token may not create PRs in this repo anyway.
- **Merge publishes; anything else expires.** The next run closes an open draft PR and
  carries nothing over. An issue goes public only once he has read every pick in full.
- **Tiers are capped at 5 / 5 / 1** (Must read, Nice to read, Bonus). These are limits,
  not quotas, and the schema enforces them.
- **Drafts are kept** in `.claude/skills/weekly-picks/drafts/` next to `TASTE.md`. The
  next run compares each draft with what was published: what he kept, moved, dropped,
  added and rewrote is the feedback the selection learns from.
- **He reviews every Pick with `keep`, `why` and an Italian comment; the polish writes the English.**
  The draft carries no comments: each Pick ends with `keep: true`, an empty `why:` and an
  empty `commentIt:`, and the draft check rejects anything else, so his words are never an
  edit of the agent's. He sets `keep: false` to drop a Pick instead of deleting it, writes
  `why` he kept or dropped it, and writes his comment in Italian, the language he thinks
  in. Every push he makes to a `weekly-picks/*` branch starts `weekly-picks-polish.yml`:
  Claude fixes the typos in his Italian, writes `comment` in English from it, and adds what
  his `why` notes teach to `TASTE.md`, in one commit he reads before merging. It runs as a
  workflow, not by hand, because a step he has to remember gets skipped. The polish agent
  may edit only that week's issue file and `TASTE.md`. A deterministic check rejects the
  commit if anything except `comment` and `commentIt` changed in the issue, or if a kept Pick
  has one comment without the other; an issue file that does not load fails the workflow
  before Claude runs, naming the YAML error. Commits by `github-actions[bot]` (the draft and
  the polish itself) do not start the polish, so the workflow cannot loop.
- **`keep` and `why` stay in the published file.** The site renders only kept Picks, and
  refuses to build while a kept Pick lacks either comment, so an unreviewed issue cannot be
  merged. Dropped Picks and every `why` stay in the file for the next run: `history.md`
  shows them to the selection agent.
- **Only he puts links in comments.** A comment may link with Markdown (`[words](https://…)`,
  HTTPS only); the card and the feed render it. The draft carries no comments, and the
  polish check rejects a link whose URL he did not write, so a
  prompt-injected candidate cannot plant one. The polish may turn a link he mistyped into
  Markdown, and `comment` must link to the same pages (a page of this site in its English
  version).
- **He steers the polish with `CLAUDE` instructions.** `CLAUDE` followed by capitals inside a
  comment (`CLAUDE TRANSLATE AGAIN IN ENGLISH`) is an instruction for the polish, which
  carries it out and deletes it. The polish check rejects an instruction left in place, and
  a draft has no comments to hold one, so only he gives them.
