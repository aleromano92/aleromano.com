# Metrics are kept for a quarter, logs and traces for a month

Prometheus, Loki and Tempo each kept 7 days. A question about "the last month" could not be
answered, and a slow drift (disk, memory, a latency that creeps up) was invisible because
the start of it had already been deleted. Measured on 12 December 2026: the disk is 40 GB
with 16 GB used; Prometheus writes about 61 MB a day, Loki about 19 MB a day before
compression, and Tempo's blocks are a few kilobytes each.

## Decisions

- **Prometheus keeps 90 days, capped at 6 GB.** 90 days is about 5.5 GB at today's rate. The
  size cap is the guarantee: when it is reached Prometheus deletes the oldest block, so a
  burst of new series shortens the history and cannot fill the disk.
- **Loki and Tempo keep 30 days.** They are small, but nginx's access log and the request
  spans carry visitors' addresses and user agents. A month answers the operational
  questions; keeping them longer would work against ADR-0005.
- **Tempo answers a search or a metrics query over the whole month.** Its defaults refuse a
  search longer than 7 days and a metrics query longer than 24 hours, so the retention
  could be stored and not read.
- **Logs that say nothing are not stored.** Loki and Tempo log at `warn`: their `info` lines
  were 50,000 a day about their own housekeeping. Grafana logs at `warn` too: its `info`
  lines were 10,700 a day, nearly all a "Plugin Request Completed" for each query its alert
  rules run. Its `search-manifest-watcher` is filtered at `error`, for a warning it repeats
  every minute. Promtail drops Tempo's
  `no jobs found`, an error and a warning every 15 seconds that only mean the compaction
  scheduler is idle. Tempo cannot be told to stop printing them. With them, "errors in the
  last day" was 2,000 for a stack with no error.
- **Request spans are named after the route.** The HTTP instrumentation names every span
  `GET`, because Astro's server has no router it knows. The middleware sets `http.route`
  and the name from Astro's route pattern (`GET /posts/[...slug]`), so latency can be
  grouped by page. Files served without the middleware keep the bare method.
- **nginx caches `/_image`.** Astro resizes an image on every request: 350 ms at the median,
  1.3 s at p95, the slowest thing the site did. The sources are fingerprinted files, so a
  cached result never goes stale. The cache has its own volume and a 1 GB cap, because the
  width in the URL is not validated and each width is a new entry.
- **The disk alerts stay where they are** (75 %, 85 %, 93 %). The new retention should settle
  near 60 %.
