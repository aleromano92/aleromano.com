# Request metrics are made from traces

Prometheus knew the host and the containers and nothing about the site. How many requests a
route takes, how many fail and how slow they are could only be asked of Tempo with TraceQL:
slow over more than a few hours, kept for a month (ADR-0021), and not usable in an alert
next to the other metrics. Tempo's config had named the `span-metrics` and `service-graphs`
processors since the first version, and Grafana's Tempo datasource pointed its service map
at Prometheus, but the metrics generator had no storage path. Tempo 3 then disables it, with
one warning at start, so nothing was ever written.

## Decisions

- **Tempo's metrics generator writes to Prometheus.** It has a write-ahead log on Tempo's
  volume and sends by remote write; Prometheus runs with `--web.enable-remote-write-receiver`.
  Port 9090 is not published and nginx does not route to it, so only the containers of the
  stack can write. The site gets `traces_spanmetrics_calls_total` and
  `traces_spanmetrics_latency` per span name, and the `traces_service_graph_*` series the
  service map reads.
- **The app does not get a metrics SDK.** Every request is already a span named after its
  route (ADR-0021). Counting spans in Tempo gives the same numbers without a second
  instrumentation in the app that could disagree with the first.
- **These metrics are kept 90 days, like the others.** Their labels are the service, the span
  name, the span kind, the span status and the HTTP status code. Nothing in them comes from
  a visitor, so the month that limits logs and traces does not apply.
- **The series stay few.** A span name is a route pattern or a bare method, never a URL, so
  the count is bounded by the number of routes: a few hundred series next to the 7,300
  Prometheus already holds. The remote write drops `traces_spanmetrics_size_total`, which
  nobody reads, and the `__metrics_gen_instance` label, which is the container's hostname
  and would start every series again at each recreation of Tempo.
- **Latency buckets go from 5 ms to 10 s.** Tempo's defaults are powers of two from 2 ms to
  16 s. Most requests answer in 2 to 70 ms and the slow ones in half a second to a second,
  so the buckets are Prometheus's usual decimal ones (5, 10, 25, 50, 100 ms, …), which read
  as round numbers on a dashboard. They must be set under
  `metrics_generator.processor`, with the whole `span-metrics` processor: the split
  `span-metrics-latency` processor ignored them in Tempo 3.1.1.
- **The infra smoke test proves the path.** It fails unless the span it sends through the
  collector shows up in Prometheus as `traces_spanmetrics_calls_total`. It sends a new span
  at each poll until then, because the generator discards a span that ended more than 30
  seconds before it arrived. A generator that is configured and silently off is the failure
  this ADR starts from.
- **One error line at each start of Tempo is accepted.** The remote write starts reading
  the write-ahead log before its first segment exists and logs `error tailing WAL` once.
  It then retries and works. Tempo restarts only when its config changes, so the line is
  not worth a drop rule in Promtail.
- **The fitness function for mounted config asks git, not the disk** (`R11`, ADR-0020).
  Docker creates a missing bind-mount source as an empty directory, so after a local run
  of the infra smoke test `acme-challenge/` existed and counted as config nobody hashed.
