# Updates arrive without anyone starting them

In December 2026 the server had run 410 days without a reboot, the nginx image was two years
old, and the monitoring images were on mid-2024 versions. Nothing was broken, and nothing
ever said there was something to update. Now each layer has a mechanism that brings updates
by itself, and one check that says when the result has drifted.

## Decisions

- **Dependabot watches every layer the repo defines**: npm, GitHub Actions, the images in the
  compose files (`docker-compose`) and the Dockerfile base image (`docker`). Images are
  pinned to exact versions (ADR-0013), so each update is a pull request.
- **Minor and patch updates merge themselves; majors wait for a person.**
  `dependabot-automerge.yml` merges once every check is green, and for an image that
  includes the infra smoke test. A major can migrate data or change behaviour (Grafana
  cannot be downgraded after one), so someone reads it first.
- **Ubuntu patches itself and reboots when it has to.** unattended-upgrades also installs
  from the `-updates` pocket, not only security, and reboots at 03:30 UTC when a kernel or
  libc needs it. The 410 days happened because updates were installed and nothing ever
  rebooted into them.
- **Docker engine patches install by themselves, within one major.** Docker's repository is
  an allowed origin, and an apt pin holds `docker-ce` on 29.x and `containerd.io` on 2.x.
  An engine update restarts every container, a few seconds of downtime at night. A new
  major waits until someone edits `/etc/apt/preferences.d/docker-major`.
- **A weekly check asks production itself** (`pq-check.yml`, `npm run check:pq`). HTTPS must
  negotiate `X25519MLKEM768` and SSH must offer `mlkem768x25519-sha256`. The infra smoke
  test proves a pull request. This check proves the server as it runs, whatever changed it.
- **What stays manual**: major versions, and the Ubuntu release upgrade every two years.
  Host settings are written by `scripts/setup-vps.sh` on a new server; an existing server
  gets a changed setting by hand.
