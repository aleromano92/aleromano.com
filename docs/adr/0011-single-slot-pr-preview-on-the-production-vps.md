# PR previews share one slot on the production VPS

A push to one of my own pull requests publishes it at <https://preview.aleromano.com>, so I can
check the change on a real server before it merges.

## Decisions

- **One slot, last push wins.** I rarely have two PRs open at once, and a subdomain per PR would
  need a wildcard certificate, which Let's Encrypt only issues through a DNS-01 challenge with
  Vercel DNS credentials on the server. Re-running a PR's `Preview` job puts it back in the slot.
  Preview jobs share one concurrency group without cancellation, so a burst of pushes ends with
  the latest one and a single `:preview` image tag never races.
- **It runs on the production VPS.** GitHub has nothing that hosts a Node server per PR, and a
  second VPS is one more machine to maintain. The container is capped at 384 MB, so a runaway
  preview gets killed before it can starve production.
- **It joins production's Docker network instead of a dedicated one.** Docker refuses to remove
  a network that still has a container attached, so the production deploy removes the preview
  container before `docker-compose down`. A production release therefore ends the current
  preview; the next push brings it back. Closing the PR that owns the slot also removes it,
  matched by the container's `aleromano.preview.pr` label.
- **The preview job reuses the production SSH key**, stored again in the `preview` environment
  because `prod` only serves `main`. This is accepted because only my own PRs from this
  repository get a preview. Dependabot and fork PRs are skipped: they never receive these
  secrets, and a failed check would block Dependabot auto-merge.
- **The container gets no production secrets.** It starts from an empty SQLite file, a throwaway
  analytics salt and no admin credentials, so `/admin` fails closed. Without
  `SMTP_HOST=smtp-relay` the contact form falls back to Ethereal and no real mail leaves.
  Analytics already reject any origin other than aleromano.com.
- **It is public but hidden from crawlers**, with `X-Robots-Tag: noindex` and a `robots.txt` that
  disallows everything. A preview holds nothing secret.
- **nginx loads the preview certificate lazily**, from a path built with `$ssl_server_name`. The
  shared nginx therefore starts before that certificate exists, and a missing or expired preview
  certificate breaks only the preview handshake, never production.
- **Every PR runs `nginx -t` on `nginx/prod.conf`**, because the preview server blocks live in
  the file that serves production. The catch-all server declares `ssl` on port 443 so that every
  listener on that port agrees and the test stays free of warnings.
- **The PR number and commit are baked in at build time** (`PUBLIC_PREVIEW_PR`,
  `PUBLIC_PREVIEW_SHA`) to render the preview banner. Some pages are prerendered, so a runtime
  variable would miss them. Production builds leave both empty and render no banner.
