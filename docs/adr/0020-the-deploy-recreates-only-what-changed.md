# The deploy recreates only what changed

Every deploy ran `docker-compose down` and then `up`. That stopped nginx, the app and the
eight monitoring containers, 22 times in one week of December 2026. For those seconds
browsers got a refused connection or a 502, Telegram's link preview failed, and Grafana lost
the session of whoever was watching the deploy. Nearly all of those deploys changed the app
image and nothing else.

## Decisions

- **The deploy runs `up -d --remove-orphans` and never `down`.** Compose compares each
  running container with its definition and its image, and recreates only the ones that
  differ. An ordinary deploy restarts the app alone: nginx keeps the port open and the
  monitoring stack keeps recording.
- **Config mounted from the repository is hashed into a `config-sha` label.** Compose does
  not look inside a mounted file, so with `up -d` a changed `prod.conf` or `loki/config.yml`
  would never be applied. The deploy writes one hash per service to `.env`
  (`NGINX_CONFIG_SHA`, `LOKI_CONFIG_SHA`, …), from exactly the paths that service mounts.
  The label carries it, so a changed file changes the definition and Compose recreates that
  service. The state lives in the container, not in the deploy: a deploy that fails halfway
  is repaired by the next one.
- **A fitness function keeps the list complete** (`R11` in `src/architecture.test.ts`). A
  production service that mounts a file from the repository without the label, or a mounted
  path the deploy does not hash, fails the build. Without it, a new config mount would
  silently stop being deployed.
- **nginx forgets the app's address after 2 seconds**, not 10. A recreated app can come back
  on another address of the Docker network, and nginx would keep sending requests to the
  old one for as long as it caches the DNS answer.
- **The app still restarts, so a deploy is a few seconds of 502 on pages nginx does not
  cache.** Starting the new app before stopping the old one would remove that too, but two
  processes would share one SQLite file and one analytics buffer (ADR-0006). Not worth it
  for a personal site.
