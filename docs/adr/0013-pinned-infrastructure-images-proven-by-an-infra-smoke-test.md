# Infrastructure images are pinned and proven by an infra smoke test

The edge ran `nginx:alpine`, a tag that moves. The deploy never pulls an image the host
already has, so production stayed on the November 2024 build for two years. That build
links OpenSSL 3.3, which cannot negotiate a post-quantum key exchange. The monitoring images
were pinned, but nothing tested a bump, so they stayed on mid-2024 versions too. Grafana, a
login page open to the internet, sat on a release line that no longer gets fixes.

## Decisions

- **Every image the VPS runs is pinned to an exact version.** A moving tag (`alpine`,
  `latest`) hides what production runs, and it never updates on a host that already holds it.
  With an exact tag, each update is a commit, and `docker compose up` pulls a tag the host
  does not have.
- **The edge must negotiate the ML-KEM hybrid.** `X25519MLKEM768` (FIPS 203 combined with
  X25519) keeps recorded traffic safe from a later quantum attack. The joint statement of
  2 December 2026 asks everyone to move to the NIST algorithms as soon as possible.
  `nginx/prod.conf` sets no `ssl_ecdh_curve`: nginx takes OpenSSL's default groups, which
  include the hybrid from OpenSSL 3.5. So the guarantee lives in the image, not in the
  config, and a test has to assert it. A client that only offers `X25519` must still connect.
- **`npm run smoke:infra` boots what production runs.** `scripts/infra-smoke/` starts nginx
  and the monitoring stack from `docker-compose.yml` and `docker-compose.prod.yml`, without
  the app. `docker-compose.smoke.yml` swaps the certificate mounts for a throwaway
  certificate, and publishes nginx on `127.0.0.1:18443` instead of ports 80 and 443. On some
  GitHub runners port 443 was already taken before the test started, which failed deploys and
  Dependabot PRs that had nothing wrong. The previous version in the upgrade check starts with
  the same file, so both answer on the same port. Every check goes through nginx, as a browser would:
  - the TLS key exchange group, for a hybrid client and for a classical one;
  - Grafana answering under `/admin/obs/`, with a healthy database;
  - Grafana's provisioning: each datasource healthy, each dashboard, alert rule and contact
    point loaded;
  - Prometheus scraping every job, and cAdvisor reporting Docker containers;
  - a span sent to the collector from another container, found again in Tempo by its id;
  - every service still running;
  - a dashboard-sized burst: 200 requests for a Grafana build script, then 60 API calls,
    none answered with 429, and the script served with Grafana's long cache lifetime.

  The expected names are read from the provisioning files, so a new dashboard or scrape job
  is checked without touching the test.
- **Grafana's static files bypass the admin rate limit.** `/admin/obs/public/` has its own
  nginx location, with no `limit_req` and no `Cache-Control: no-store`. Grafana 13 loads
  about 140 files per dashboard. Under the shared limit of 300 requests a minute, nginx
  answered some of them, and the data queries behind them, with 429, and the panels showed
  "Loading chunk failed". The files are public and fingerprinted, so they need neither the
  limit nor the no-store header, which made the browser fetch all of them again on every
  page. The limit stays on Grafana's pages and API, where the login is.
- **CI runs it on every pull request and before every deploy** (job `infra-smoke` in
  `deploy.yml`). An image bump that breaks the nginx config, the handshake or the
  provisioning cannot reach production.
- **The deploy pulls missing images before it stops anything** (`pull --policy missing`). A
  bumped tag is a download of hundreds of megabytes. Pulled after `down`, it would add that
  time to the outage. Pulled first, a registry failure stops the deploy while the old
  containers are still serving. Images the host already has are not checked again, so an
  ordinary deploy does not depend on Docker Hub.
- **A changed stack is tested as an upgrade, not as a fresh install.** When a compose file,
  `observability/` or `nginx/` differs from the previous commit, the test first starts the
  stack as it was there, and waits until it holds a trace, metrics and logs. It asks Tempo to
  write its traces to storage, stops everything, and starts the new versions on the same
  volumes. The trace, the metrics and the logs must still be readable. So a new Grafana
  migrates a database the old one wrote, and a new Tempo, Loki or Prometheus reads the old
  one's files.
- **It still never sees production data.** The volumes it upgrades hold a few minutes of
  the test's own data. Before a major, back up the volume of a service that cannot be
  downgraded (Grafana, Tempo 3, Prometheus 3).
- **The deploy action follows a release tag.** `appleboy/ssh-action` receives every
  production secret, so it is pinned like any other dependency instead of tracking `master`.
