---
title: 'DIY in the AI era: farewell Vercel'
description: How AI-assisted development helped me abandon PaaS abstractions and go back to basics
blogPostSlug: about-this-site
language: en
theme: default
info: |
  How AI-assisted development helped me abandon PaaS abstractions and go back to basics.
  https://aleromano.com/posts/about-this-site
author: Alessandro Romano
colorSchema: dark
routerMode: hash
transition: slide-left
clickAnimation: up
favicon: /favicon.svg
titleTemplate: "%s · Alessandro Romano"
browserExporter: true
exportFilename: about-this-site
preloadImages: false
drawings:
  persist: false
fonts:
  sans: Nunito Sans Variable
  serif: Fraunces Variable
  mono: Fira Code Variable
  provider: none
agenda:
  - icon: 🔔
    text: Observability
  - icon: 📊
    text: Analytics
  - icon: 🚀
    text: Deploy
  - icon: 🛡️
    text: Security
layout: full
class: screenshot bleed
---

<img src="./assets/about-this-site/cover.png" alt="DIY in the AI era: farewell Vercel" />

<!--
Don't introduce yourself yet. Don't tell a joke. Let the cover slide sit for a moment, then move straight to the promise.
-->

---

## By the end of this talk...

<div>

<p class="lead">You will know <strong>how to build</strong> — from scratch:</p>

<v-clicks>

- 🔔 Observability: crash alerts without Datadog
- 📊 Analytics: visitor tracking without Google
- 🚀 Deploy: CI/CD without Vercel
- 🛡️ Security: bot blocking without Cloudflare

</v-clicks>

<p v-click class="kicker">On a €4 VPS. With AI as your pair programmer.</p>

</div>

<!--
This is the empowerment promise. Say it clearly and slowly. Pause on each item. Make them believe they will actually leave with something concrete — not just inspiration. The last fragment is the thesis: AI makes going back to basics accessible to everyone, regardless of ops experience. [Hold the final slide for 3 seconds before advancing.]
-->

---

<div class="beside-portrait">

## Who Am I? 👋

<p class="name">Alessandro Romano</p>

<v-clicks>

- Senior Engineering Manager at Mollie 💳
- Father of 2
- "I like to understand how things work" 🔧

</v-clicks>

</div>

<img
  src="../public/alepro.png"
  alt="Alessandro Romano"
  class="portrait"
  v-motion
  :initial="{ x: 120, opacity: 0 }"
  :enter="{ x: 0, opacity: 1, transition: { delay: 150, duration: 800 } }"
/>

<style>
.slidev-layout ul {
  font-size: var(--fs-deck-5);
}
.name {
  font-size: var(--fs-deck-6);
  font-weight: 700;
  color: var(--accent);
  margin: calc(-1 * var(--sp-8)) 0 var(--sp-24);
}
.portrait {
  position: absolute;
  right: var(--sp-32);
  bottom: 0;
  height: 88%;
  filter: drop-shadow(0 0 var(--sp-40) var(--stage-glow));
}
</style>

<!--
Credentials come AFTER the promise, not before. The audience already knows why they should listen — now they learn who's talking. Keep this short: 30 seconds. Name, company, the one trait that makes this talk credible ("I like to understand how things work"). That's all. The paternity leave story comes later when it has more impact.
-->

---
layout: center
class: text-center
---

## When did you last configure a server?

<p v-click class="beat">Last year?</p>
<p v-click class="beat">5 years ago?</p>
<p v-click class="beat punch">Never?</p>

<!--
Raise your hand. Most engineers today have never configured a server. That's not a failure — it's a sign of how effective the tools have become. But it comes with a cost.
-->

---

## What PaaS gave us ✅

<v-clicks>

- Zero server configuration
- Instant SSL, CDN, previews
- Focus on product, not infrastructure
- Push to `main`. Done.

</v-clicks>

<!--
This is real. PaaS platforms democratized software deployment. They allowed smaller teams to ship production-quality software without a dedicated ops team.
-->

---
layout: center
class: text-center
---

# But.

<img src="./assets/about-this-site/iceberg.jpg" alt="Iceberg" class="photo mx-auto mt-8 h-80" />

<!--
An iceberg. We see the deploy button. Underneath? Nginx, Docker, SSL termination, process managers, log rotation, health checks, load balancers...
-->

---

## What we stopped seeing

<v-clicks>

- How an HTTP server routes traffic
- How SSL certificates are renewed
- How processes restart after a crash
- How logs are collected and stored
- How deployments actually happen

</v-clicks>

<!--
These aren't obscure topics. They're the foundations of how the internet works. And most engineers working today have never touched them.
-->

---
layout: center
class: text-center
---

## Fear of what you don't understand.

<img src="./assets/about-this-site/tunnel.jpg" alt="Dark tunnel" class="photo mx-auto mt-8 h-80" />

<!--
It is human to fear what you don't understand. The more PaaS abstracts away, the wider the gap grows — and the harder it becomes to close it. It's a vicious cycle. [Pause here. Let the image sit. Then:] "The rules changed."
-->

---
layout: center
class: text-center
---

# The rules changed.

<p class="lead mt-8">AI-assisted development made it possible to <span v-mark="{ multiline: true, at: 1, type: 'highlight', color: '#facc1555' }"><strong>experiment faster</strong></span> than ever.</p>

<!--
If I can try something, without being an expert, in an afternoon instead of a weekend, I can afford to go lower level. The cost of learning dropped dramatically. AI is the enabler.
-->

---
layout: center
class: text-center
---

## AI-Assisted Development

<p class="beat">Not just <span v-mark="{ multiline: true, at: 1, type: 'strike-through', color: '#ef4444', strokeWidth: 3 }">faster code</span>.</p>
<p v-click="1" class="beat">Lower activation energy for learning new things.</p>
<p v-click="2" class="beat">Explore and deep dive.</p>

<!--
I could try things I'd been avoiding because the failure cost felt too high. "I don't know Docker well enough" — now you can learn Docker in an afternoon with AI alongside you. Let me take you on a quick trip.
-->

---

## I've been here before.

<div class="grid grid-cols-2 gap-10 items-center">

<img src="./assets/about-this-site/php-code.jpg" alt="LAMP Stack" class="photo h-64 w-full object-cover" />

<div>

<p class="lead">2006. A PHP site. A dream.</p>

```php
<?php echo "Hello, World!"; ?>
```

</div>

</div>

<!--
Before PaaS existed, we did all of this ourselves. Not because we were brave — because there was no other way. PHP was the web. If you wanted a dynamic site in 2000's, you wrote PHP. No frameworks, no npm, no build step. A text editor, an FTP client, and a dream. I built forums, guestbooks, countdown timers. Everything felt possible.
-->

---

<div class="grid grid-cols-2 gap-10 items-center h-full">

<img src="./assets/about-this-site/vintage-computer.jpg" alt="Vintage computer" class="photo h-80 w-full object-cover" />

<div>

## FileZilla

<p v-click class="beat">Drag &amp; Drop</p>
<p v-click class="beat">Pray 🙏</p>

</div>

</div>

<!--
Deploying meant opening FileZilla, connecting to your host via FTP, and dragging files from the left panel to the right. You'd watch the progress bar and pray you didn't overwrite the wrong file. No rollbacks. No previews. No CI. Just vibes. And it worked.
-->

---

<div class="grid grid-cols-2 gap-10 items-center h-full">

<img src="./assets/about-this-site/old-computers.jpg" alt="Old computers" class="photo h-80 w-full object-cover" />

<div>

## My tower PC*

<p v-click class="beat"><img src="./assets/about-this-site/dyndns.svg" alt="DynDNS logo" class="inline h-10 mr-2 align-middle" /> DynDNS</p>
<p v-click class="beat">From Home 🏠</p>

</div>

</div>

<!--
For a while, I hosted my site from my own bedroom. My ISP gave me a dynamic IP, so I used DynDNS to keep a domain pointed at it. Apache was the web server. My tower PC was the server. It went down every time there was a power cut. But I knew exactly how it worked — because I had built every piece of it myself.
-->

---
layout: center
class: text-center
---

## My new playground: [aleromano.com](https://aleromano.com)

<p class="beat mt-10">1 month paternity leave 👶</p>
<p v-click class="beat">€4/month Hetzner VPS</p>
<p v-click class="beat punch">No PaaS &amp; No SaaS</p>

<!--
I rebuilt my personal site on a Hetzner CX22 VPS. 2 vCPUs, 4GB RAM, 40GB SSD. €4 per month. I had 1 month of Paternity leave as my second child was born. Let me show you my 4 pillars of DIY.
-->

---
class: text-center
clicks: 4
---

# 4 pillars

<Agenda reveal />

<!--
[Verbal punctuation] We've set up the problem. Now the evidence. Four areas where I replaced SaaS tools with self-built solutions — each one in a few afternoons, with AI as my pair programmer. In each case I came out understanding something I never would have learned behind a deploy button. Let's go.
-->

---
class: text-center
transition: fade-out
chapter: 1
---

# 4 pillars

<Agenda :active="1" />

<p class="subtitle">systemd + Node.js + Telegram 🔔</p>

<!--
[Verbal punctuation] Pillar one of four. How do you know when your app crashes at 3am? With Vercel or Datadog, an alert just appears. Let me show you what's actually behind it.
-->

---

## What it monitors

```js {2-4|6-7|8-11}
const CONFIG = {
  containerCheckInterval: 60000,  // every 1 min
  logCheckInterval:       300000, // every 5 min
  websiteCheckInterval:   180000, // every 3 min

  website: { url: 'https://aleromano.com' },
  containers: ['app-app-1', 'app-nginx-1', 'app-smtp-relay-1'],
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    chatId:   process.env.TELEGRAM_CHAT_ID,
  },
};
```

<!--
Three independent checks on independent intervals: Docker container health, Docker log errors, and website availability. All configured in one place. The Telegram credentials come from environment variables — never hardcoded.
-->

---

## Alerts → Telegram

```js {1-3|5-10}
const since = Math.floor((Date.now() - CONFIG.logCheckInterval) / 1000);
const cmd = `docker logs --since ${since} ${containerName} 2>&1 \
  | grep -i "error|exception|fatal" | tail -n 10`;

exec(cmd, (_, stdout) => {
  if (stdout.trim())
    sendTelegramNotification(
      `📋 <b>Errors in ${containerName}</b>\n\n<pre>${stdout}</pre>`
    );
});
```

<!--
Every 5 minutes it asks Docker for recent logs from each container, pipes them through grep, and if anything matches — it sends a formatted Telegram message with the error lines. No log aggregation service. No agent to install. Just Node.js calling docker.
-->

---
layout: full
class: screenshot
---

<img src="./assets/about-this-site/telegram-o11y.png" alt="Screenshot from my Telegram bot" />

---

## What is systemd?

<div>

<p class="lead">The init system that Linux runs <strong>first</strong> on boot.</p>

<v-clicks>

- Starts and stops services
- Restarts them on crash
- Manages dependencies between services
- Replaces cron, nohup, screen, forever, pm2

</v-clicks>

</div>

<!--
systemd is PID 1 — the very first process Linux starts. Everything else is its child. It reads "unit files" — INI config files that describe how to run a service. If you've ever used pm2 or forever to keep a Node.js app alive, systemd does the same thing — but at the OS level, before anything else starts, and it's already installed on every Linux server.
-->

---
class: dense-code
---

## The systemd unit file

```ini {1-4|6-7|8-10|11-12|13-14|15}
[Unit]
Description=VPS Observability Daemon
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=deploy
Group=docker
ExecStart=/usr/bin/node /opt/scripts/monitor.js
Restart=always
RestartSec=10
Environment=TELEGRAM_BOT_TOKEN=...
Environment=TELEGRAM_CHAT_ID=...
StandardOutput=append:/var/log/observability.log
```

<!--
Step by step: [Unit] declares dependencies — start only after network and Docker are up, and if Docker isn't running, don't even try. Type=simple means the process itself IS the service (no forking). User=deploy + Group=docker means it runs as a non-root user that has permission to talk to the Docker socket — principle of least privilege. ExecStart is just the command you'd run manually. Restart=always + RestartSec=10 means if the process dies for any reason, wait 10 seconds and try again — forever. Environment injects secrets without hardcoding them. StandardOutput=append writes logs to a file, so you can tail -f or ship them to Loki. One file. systemctl enable + start. Done.
-->

---
layout: center
class: text-center
---

## But what if you need graphs?

<p v-click class="beat">Dashboards? Retention? Alerting rules?</p>
<p v-click class="beat">You need Prometheus + Loki + Grafana.</p>
<p v-click class="beat punch">Sounds scary?</p>

<!--
The bash script is great for "tell me when something breaks." But what if you want to understand trends? Memory usage over time? Request latency? You need the Grafana stack. And yes, it sounds intimidating.
-->

---

## Grafana stack in docker-compose

```yaml {2-5|7-9|11-12}
services:
  grafana:
    image: grafana/grafana:latest
    ports: ["3000:3000"]
    volumes: [grafana-data:/var/lib/grafana]

  prometheus:
    image: prom/prometheus:latest
    volumes: [./prometheus.yml:/etc/prometheus/prometheus.yml]

  loki:
    image: grafana/loki:latest
```

<!--
Three services. One docker-compose file. AI can generate the prometheus.yml scrape config and the Loki datasource config in minutes. You can have this running on your VPS in an afternoon. And once you've set it up — you understand what Datadog is actually doing for you.
-->

---
layout: full
class: screenshot
---

<img src="./assets/about-this-site/grafana-1.png" alt="Screenshot from my Grafana logs" />

---
layout: full
class: screenshot
---

<img src="./assets/about-this-site/grafana-2.png" alt="Screenshot from my Grafana VPS usage" />

---
class: text-center
transition: fade-out
chapter: 2
---

# 4 pillars

<Agenda :active="2" />

<p class="subtitle">TypeScript + SQLite + no cookies 📊</p>

<!--
[Verbal punctuation] That's pillar one done — crash alerts without a vendor. Now pillar two: analytics. How many people visited your site today? What pages do they read? No Google Analytics. No consent banners. Here's what I built instead.
-->

---

## Client side: fire and forget

```ts {2-7|6|7|10-15}
function sendEvent(event: AnalyticsEvent): void {
  fetch('/api/analytics/collect', {
    method: 'POST',
    body: JSON.stringify(event),
    headers: { 'Content-Type': 'application/json' },
    keepalive: true, // survives tab close
  }).catch(() => {}); // never break the UX
}

// Respects DNT and Global Privacy Control
if (!shouldRespectPrivacy()) {
  sendPageView();
  initClickTracking();
  initTimeTracking();
}
```

<!--
Three event types: page_view, click, time_on_page. The keepalive flag ensures the request completes even if the user closes the tab. And before sending anything, it checks for Do Not Track and Global Privacy Control — if the user has opted out, nothing is sent. No consent banner needed.
-->

---

## Server side: privacy by design

```ts {3|4|5|6}
// Hash = SHA256(IP + UserAgent + Date + Salt)
// Rotates daily — no cross-day tracking, no cookies
function generateVisitorHash(ip: string, userAgent: string): string {
  const today = new Date().toISOString().split('T')[0];
  const input = `${ip}|${userAgent}|${today}|${HASH_SALT}`;
  return createHash('sha256').update(input).digest('hex').substring(0, 16);
}
```

<!--
No IP addresses stored. No cookies. The visitor hash is a SHA256 of IP + UserAgent + date + a secret salt. It resets every day, so you can count unique visitors per day without tracking anyone across sessions. This is privacy by design, not privacy by policy.
-->

---

## SQLite: the database you already have

<div>

<v-clicks>

- A **file** on disk — zero config, zero server
- Add it to Node.js with `better-sqlite3`
- Fast enough for millions of rows
- Full SQL: joins, aggregations, indexes

</v-clicks>

<p v-click class="kicker">The right tool for a personal site.</p>

</div>

<!--
SQLite isn't a toy. It's the most deployed database engine in the world — it's in your phone, your browser, your TV. For a personal site with thousands of daily events, it's not just good enough. It's perfect. No Docker container for Postgres. No connection pool. No migration framework. Just a file.
-->

---
class: dense-code
---

## The schema

```sql {1-7|9-10|12-18}
CREATE TABLE analytics_visits (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_hash  TEXT    NOT NULL,
  path          TEXT    NOT NULL,
  referrer      TEXT,
  timestamp     INTEGER NOT NULL
);

CREATE INDEX idx_visits_path      ON analytics_visits(path);
CREATE INDEX idx_visits_timestamp ON analytics_visits(timestamp);

CREATE TABLE analytics_events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_hash TEXT    NOT NULL,
  event_type   TEXT    NOT NULL,
  payload      TEXT,
  timestamp    INTEGER NOT NULL
);
```

<!--
Two tables. Visits and events. The indexes on path and timestamp are the two columns you'll always filter on: "how many views did /blog get?" and "how many visitors today?". Without them, SQLite scans every row. With them, it jumps straight to the answer.
-->

---

## Querying: top pages & unique visitors

```sql {1-6|8-11}
-- Top pages in the last 7 days
SELECT path, COUNT(*) AS views
FROM analytics_visits
WHERE timestamp > strftime('%s', 'now', '-7 days')
GROUP BY path
ORDER BY views DESC;

-- Unique visitors today
SELECT COUNT(DISTINCT visitor_hash) AS visitors
FROM analytics_visits
WHERE timestamp > strftime('%s', 'now', 'start of day');
```

<!--
This is the SQL you'd write on day one. No ORM. No query builder. Just SQL — the language that's been answering questions about data since 1974. The indexes make both queries fast, even with millions of rows. And you can run these directly in the terminal with the sqlite3 CLI.
-->

---
layout: full
class: screenshot
---

<img src="./assets/about-this-site/admin-analytics.png" alt="Screenshot from my analytics admin page" />

<!--
The database is two tables: analytics_visits and analytics_events. I added a simple admin page at /admin/analytics to see the results.
-->

---
class: text-center
transition: fade-out
chapter: 3
---

# 4 pillars

<Agenda :active="3" />

<p class="subtitle">GitHub Actions + Docker 🐳</p>

<!--
[Verbal punctuation] Pillar one: observability — done. Pillar two: analytics — done. Now the one that sounds most intimidating: deployment. With Vercel, it's one click. Let me show you what that one click actually does — and how to own it yourself.
-->

---
class: dense-code
---

## The Dockerfile

```dockerfile {1-2|4-5|7-10|12-14|16-18|20-21}
FROM node:20-alpine AS base
WORKDIR /app

# Copy only package files first → cache layer
COPY package.json package-lock.json ./

FROM base AS build-deps
RUN npm install
FROM base AS prod-deps
RUN npm install --omit=dev

FROM build-deps AS build
COPY . .
RUN npm run build

FROM base AS runtime
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

ENV HOST=0.0.0.0 PORT=4321
CMD ["node", "./dist/server/entry.mjs"]
```

<!--
Multi-stage build. The base stage installs nothing — just sets the working directory. Build-deps and build stages compile the Astro project. The final runtime stage copies only what's needed: no source code, no devDependencies. The image is lean. Layer caching means if package.json didn't change, npm install is skipped entirely.
-->

---

## docker-compose: wiring it all together

<v-clicks>

- One file defines every service — app, nginx, SMTP relay
- Handles networking, volumes, and restart policies
- Two files: `docker-compose.yml` (base) + `docker-compose.prod.yml` (overrides)
- A single command brings the whole stack up or down

</v-clicks>

<!--
The Dockerfile describes how to build one image. docker-compose describes how to run multiple containers together as a system. You get one network where services talk to each other by name, shared volumes, and restart policies — all in one file. The split between base and prod compose files means you can override just what's different in production without duplicating everything.
-->

---
class: dense-code
---

## The docker-compose.yml

```yaml {1-5|7-13|15-18|20}
services:
  app:
    image: ghcr.io/aleromano92/aleromano.com:latest
    restart: unless-stopped
    volumes: [analytics-data:/app/data]

  nginx:
    image: nginx:alpine
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - letsencrypt:/etc/letsencrypt:ro

  smtp-relay:
    image: namshi/smtp
    restart: unless-stopped
    environment: [MAILNAME=${MAILNAME}]

volumes: { analytics-data: {}, letsencrypt: {} }
```

<!--
Three services. App pulls the image built by CI — never built on the VPS itself. nginx sits in front, handles SSL termination and static caching, and forwards requests to the app by container name. The smtp-relay lets the app send emails without managing an SMTP server. Volumes persist the SQLite database and the Let's Encrypt certificates across restarts. The whole stack starts with docker-compose up -d.
-->

---

## GitHub Actions: CI/CD in 3 steps

<div>

<p class="lead">Triggered on every push to <code>main</code></p>

<v-clicks>

- 1️⃣ Checkout code &amp; authenticate to GHCR
- 2️⃣ Build Docker image &amp; push to registry
- 3️⃣ SSH into Hetzner &amp; restart the stack

</v-clicks>

<p v-click class="kicker">Free for public repos.</p>

</div>

<!--
GitHub Actions runs on GitHub's infrastructure — you write a YAML file, push to main, and a runner picks it up. For public repos it's completely free. The workflow has exactly three jobs: authenticate, build and push the image, then SSH into the VPS and bring the new container up. Let's walk through each one.
-->

---

## Step 1: checkout &amp; authenticate

```yaml {1-2|4-9}
- name: Checkout repository
  uses: actions/checkout@v4

- name: Log in to GitHub Container Registry
  uses: docker/login-action@v3
  with:
    registry: ghcr.io
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
```

<!--
The workflow starts by fetching the repo at the current commit SHA, then authenticating to GHCR using the built-in GITHUB_TOKEN — no extra secret needed for the registry login.
-->

---

## Step 2: build &amp; push to GHCR

```yaml {1-6|7-8}
- name: Build and push Docker image
  uses: docker/build-push-action@v5
  with:
    context: .
    push: true
    tags: ghcr.io/${{ github.repository }}:latest
    cache-from: type=gha
    cache-to: type=gha,mode=max
```

<!--
Every push to main triggers CI. GitHub Actions builds the Docker image and pushes it to the GitHub Container Registry. GHA cache means rebuilds are fast — only changed layers get rebuilt.
-->

---

## Step 3: SSH into Hetzner &amp; deploy

```yaml {1-5|7-8|9|10-13|14}
- name: Deploy to Hetzner
  uses: appleboy/ssh-action@master
  with:
    host: ${{ secrets.HETZNER_HOST }}
    key: ${{ secrets.HETZNER_SSH_KEY }}
    script: |
      cd ~/app
      git reset --hard origin/main
      docker pull ghcr.io/${{ github.repository }}:latest
      docker-compose -f docker-compose.yml \
        -f docker-compose.prod.yml down
      docker-compose -f docker-compose.yml \
        -f docker-compose.prod.yml up -d
      docker image prune -f
```

<!--
The deploy job SSHes into the Hetzner VPS, pulls the freshly built image from GHCR, and restarts with docker-compose. No magic platform button — just a script I can read line by line. Rollback is `git reset` + redeploy.
-->

---
class: text-center
transition: fade-out
chapter: 4
---

# 4 pillars

<Agenda :active="4" />

<p class="subtitle">nginx rules, no Cloudflare 🛡️</p>

<!--
[Verbal punctuation] Three pillars down. One to go. This last one I didn't plan — it started by accident. I just opened my access logs.
-->

---

## Open your access logs.

<div>

```text {1|2|3|4}
188.245.236.17 "GET /wp-admin/setup-config.php" 444
45.33.32.156   "GET /phpmyadmin/index.php" 444
91.212.166.22  "GET /.env" 444
185.220.101.4  "GET /?id=1 UNION SELECT username,password FROM users" 444
```

<p v-click class="kicker">Your site runs Astro. They're looking for WordPress.</p>

</div>

<!--
Within days of going live, the logs filled up with this. Bots scanning the entire internet, probing every server for WordPress, phpMyAdmin, exposed .env files, SQL injection entry points. This is the ambient noise of the internet. Most "traffic" is not humans.
-->

---

## The internet is mostly bots. 🤖

<div>

<v-clicks>

- `.env` hunters looking for leaked secrets
- WordPress scanners (your site runs Astro)
- SQL injection on a static blog
- Vulnerability scanners probing every port

</v-clicks>

<p v-click class="kicker">Cloudflare hides this from you.</p>
<p v-click class="kicker !mt-2">nginx shows you the truth.</p>

</div>

<!--
This is actually fascinating. When you run your own server, you see the raw internet. Every probe, every scan, every bot. Your platform providers have been quietly absorbing this on your behalf, invisibly.
-->

---
class: dense-code
---

## 444 — the silent drop

```nginx {1-7|9-12|14-17}
# Requests via IP (not domain) → connection closed, no response
server {
    listen 80 default_server;
    listen 443 default_server;
    ssl_reject_handshake on;
    return 444;
}

# WordPress/phpmyadmin hunters
location ~* /(wp-admin|phpmyadmin|cpanel) {
    return 444;
}

# PHP probes on a Node.js server
location ~* \.(php|asp|jsp|cgi)$ {
    return 444;
}
```

<!--
HTTP 444 is nginx-specific: close the connection without sending a response. No 404, no error page. Silence. Bots get nothing — they don't even know the server exists. These three blocks eliminate 99% of the noise.
-->

---

## SQL injection on a static blog 😂

<div>

```nginx
location ~* \?(.*)(select|union|insert|drop|delete)(.*)$ {
    return 444;
}
```

<p class="kicker">Someone tried to <code>DROP TABLE</code> my blog posts.</p>

</div>

<!--
This is my favorite. SQL injection against a site with no SQL endpoint exposed in query strings. You block it anyway — because one day you might add an API, and the rule is already there.
-->

---

## Rate limiting without a WAF

<div>

```nginx {1-2|4-7}
# 5 requests/minute per IP on /admin
limit_req_zone $binary_remote_addr zone=ADMIN:1m rate=5r/m;

location /admin {
    limit_req zone=ADMIN burst=2 nodelay;
    limit_req_status 429;
}
```

<p v-click class="kicker">Enough for you. Nothing for a brute force attack.</p>

</div>

<!--
One directive to define the zone, one to apply it. Brute force needs thousands of requests per minute. You need five. No WAF subscription. No vendor. Just config.
-->

---

## Let's Encrypt: free SSL for everyone

<div>

<v-clicks>

- A non-profit Certificate Authority — trusted by all browsers
- Issues certificates in **seconds**, for free
- Valid 90 days — designed for automation
- Powers ~350 million active certificates

</v-clicks>

<p v-click class="kicker">Before 2015: SSL cost €50–200/year per domain.</p>

</div>

<!--
Let's Encrypt launched in 2015 and killed the SSL certificate market overnight. Before it existed, you had to buy a certificate from a CA, wait for validation, and manually install it. Now it's a one-liner. The 90-day validity isn't a limitation — it's a forcing function for automation. If you have to renew manually every 90 days, you will automate it.
-->

---
layout: full
class: screenshot
---

<img src="./assets/about-this-site/certificate.png" alt="The aleromano.com Let's Encrypt certificate" />

---

## certbot

```bash {1-2|4-6|8-9}
# Get a certificate and auto-configure nginx
certbot --nginx -d aleromano.com -d www.aleromano.com

# certbot writes this into your nginx config:
# ssl_certificate     /etc/letsencrypt/live/aleromano.com/fullchain.pem;
# ssl_certificate_key /etc/letsencrypt/live/aleromano.com/privkey.pem;

# Auto-renewal runs via a systemd timer — already active after install
systemctl status certbot.timer
```

<!--
One command. certbot talks to Let's Encrypt, proves you own the domain via an HTTP challenge, downloads the certificate, and edits your nginx config automatically. The renewal timer is installed alongside certbot and runs twice a day. If a certificate is within 30 days of expiry, it renews — then reloads nginx. You set it up once and never think about it again. SSL just works.
-->

---

## What you get without Cloudflare

<div>

<v-clicks>

- HTTPS with Let's Encrypt (free)
- Bot blocking at the nginx layer
- Rate limiting on sensitive routes
- Security headers: HSTS, CSP, X-Frame-Options
- Zero vendor dependency

</v-clicks>

<p v-click class="kicker">Not better than Cloudflare.</p>
<p v-click class="kicker !mt-2">But you built it. You understand it.</p>

</div>

<!--
Cloudflare's DDoS protection and global CDN are world-class. Use them for production. But for a side project? You can implement the basics yourself in an afternoon. And when you do, you understand what Cloudflare is doing for you.
-->

---
chapter: 0
---

## What we just built together

<div class="cards-2x2">
  <div v-click class="card">
    <div class="emoji">🔔</div>
    <div>
      <div class="title">Observability</div>
      <div class="caption">Node.js daemon + systemd + Telegram</div>
    </div>
  </div>
  <div v-click class="card">
    <div class="emoji">📊</div>
    <div>
      <div class="title">Analytics</div>
      <div class="caption">TypeScript + SQLite + SHA256 hashing</div>
    </div>
  </div>
  <div v-click class="card">
    <div class="emoji">🚀</div>
    <div>
      <div class="title">Deploy</div>
      <div class="caption">Dockerfile + GitHub Actions + Hetzner VPS</div>
    </div>
  </div>
  <div v-click class="card">
    <div class="emoji">🛡️</div>
    <div>
      <div class="title">Security</div>
      <div class="caption">nginx 444 + rate limiting, no WAF</div>
    </div>
  </div>
</div>

<!--
[Cycle of three — this is the second time they hear the full list.] We promised four things at the start. Here they are. Each one took an afternoon. Each one taught me something I never learned using Vercel. Say it out loud: observability, analytics, deploy, security. All of it. Without a single SaaS subscription for these features. Now let me tell you what this actually means.
-->

---
layout: center
class: text-center big
---

# Less magic.

<h1 v-click class="punch">More understanding.</h1>

<!--
That's the thesis. Not "never use PaaS again." Choose deliberately. Use Vercel for your startup. Use a VPS for your side project. But know what each choice costs you in understanding.
-->

---
layout: center
class: text-center
---

## The opportunity

<p class="beat mt-8">AI + fundamentals = <span v-mark="{ multiline: true, at: 1, type: 'highlight', color: '#facc1555' }"><strong>more work, not less.</strong></span></p>

<p v-click="2" class="kicker">For those who use AI <strong>and</strong> know the basics.</p>

<!--
The engineers who will thrive are not the ones who only know how to prompt. They're the ones who use AI as a force multiplier on top of real understanding. The fundamentals are more valuable than ever — because AI can write the code, but you still need to know if it's right.
-->

---

## What you can go build tomorrow

<div>

<div class="cards-2x2">
  <div class="card"><div class="emoji">🔔</div><div class="title">0-noise alerts</div></div>
  <div class="card"><div class="emoji">📊</div><div class="title">Privacy-first analytics</div></div>
  <div class="card"><div class="emoji">🚀</div><div class="title">Full CI/CD pipeline</div></div>
  <div class="card"><div class="emoji">🛡️</div><div class="title">Bot &amp; brute-force protection</div></div>
</div>

<p class="contacts"><strong>Blog</strong> <a href="https://aleromano.com" target="_blank">aleromano.com</a> · <strong>X</strong> <a href="https://x.com/_aleromano" target="_blank">@_aleromano</a> · <strong>LinkedIn</strong> <a href="https://linkedin.com/in/alessandroromano92" target="_blank">/in/alessandroromano92</a></p>

</div>

<style>
.contacts {
  margin-top: var(--sp-40);
  font-size: var(--fs-deck-4);
  text-align: center;
}
</style>

<!--
[Contribution slide — leave this on screen during the entire Q&A.] Don't say "thank you". Don't say "any questions?". Just stop. Let this slide speak. Then salute: "It's been a pleasure sharing this with you. I'm happy to go deeper on any of these — come find me after the talk or reach out online." [Step back from the mic. Let the audience lead.]
-->

---
layout: full
class: screenshot bleed
---

<img src="./assets/about-this-site/kudos.png" alt="Kudos" />
