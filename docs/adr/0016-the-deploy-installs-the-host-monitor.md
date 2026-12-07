# The deploy installs the host monitor, and the monitor reports drift

The Telegram monitor (ADR-0009) runs on the host, outside Docker, from
`/home/deploy/observability`. That copy was pasted by hand, so a change to
`scripts/observability/monitor.js` in the repo did nothing until someone remembered to copy
it and restart the service. Its log grew to 227 MB because nothing rotated it. And it only
watched for outages: it said nothing during the 410 days the server went without a reboot.

## Decisions

- **The deploy's last step installs the monitor.** It compares every `.js` file in
  `scripts/observability` with the installed copy. When one differs, it installs them all,
  each through a temporary name and a rename, so the service never loads half a file.
- **It restarts the monitor without root.** The `deploy` user owns the process, so the step
  stops it with a plain `kill`, and systemd starts it again (`Restart=always`). No sudo rule
  is needed. The step waits for a new process and fails the deploy if none appears within a
  minute. It runs after the site is verified, so a broken monitor turns the deploy red
  without holding back the site.
- **Drift is a daily report, not an outage alert.** `drift.js` turns five facts into
  findings: a reboot pending for 3 days, package lists not refreshed for 3 days, 30 or more
  upgradable packages, a certificate with under 14 days left, a new Ubuntu release. They are
  the signs that the automation of ADR-0015 has stopped. Each finding repeats on its own
  schedule (daily when urgent, weekly for piled-up upgrades, monthly for a new release), so
  a known state does not flood the chat.
- **A failed Telegram call no longer kills the monitor.** An unhandled rejection used to end
  the process; systemd restarted it, and it announced itself again. Now it is logged.
- **logrotate keeps 90 days of logs.** The rule uses `copytruncate`, because systemd holds
  the file open for the service's output. Installing the rule needs root: `install.sh` does
  it on a new server, and an existing server gets it by hand once.
