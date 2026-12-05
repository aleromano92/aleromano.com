# The contact form submits mail straight to Gmail

The app used to hand contact mail to a relay container (`namshi/smtp`: Exim 4.92 on Debian
10), which forwarded it to Gmail. That image was last built in 2020, its base system is past
end of life, and nothing updates it. Its TLS library cannot negotiate a post-quantum key
exchange, so the Gmail app password and every Lead crossed the internet on a classical
handshake. A relay also hides failures: it accepts the message, and when Gmail later refuses
it (an expired app password, for example), the Lead sits in a queue nobody reads.

## Decisions

- **The app is the SMTP client.** nodemailer submits to `smtp.gmail.com:587` with the Gmail
  app password (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`). There is one container
  fewer to patch, and TLS comes from Node's OpenSSL 3.5, which negotiates the ML-KEM hybrid
  with Gmail.
- **STARTTLS is mandatory** (`requireTLS`). The credentials never travel in clear text. If
  the server, or someone in the path, does not offer STARTTLS, the send fails.
- **Port 587, not 465.** Hetzner blocks outgoing ports 25 and 465 by default. Port 465 with
  implicit TLS still works when configured.
- **No queue, one retry.** A failed delivery is tried once more. If that fails too, the
  visitor sees an error and can send again, and the error is logged, which the host monitor
  reports on Telegram. This follows ADR-0001: a Lead may be asked to retry, but it never
  disappears silently. Timeouts cap one attempt at about 20 seconds, so two attempts end
  before nginx gives up on the request.
- **A half-configured transport is an error, not a test account.** With no SMTP setting at
  all, development falls back to an Ethereal test inbox. With some settings but not all, the
  API answers 500. Production always sets `SMTP_HOST`, so a missing secret cannot quietly
  send Leads to a throwaway inbox.
- **The deploy removes orphans** (`down --remove-orphans`). A service deleted from the
  compose file would otherwise keep running, as the relay would have.
