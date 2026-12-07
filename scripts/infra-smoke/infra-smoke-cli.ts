import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  API_BURST,
  burstFailures,
  cachingFailures,
  CLASSICAL_GROUP,
  EDGE_HOST,
  emptyExpectations,
  type Expectations,
  expectationsFrom,
  firstBuildAsset,
  firstSampleValue,
  HYBRID_GROUP,
  infraFailures,
  namesOf,
  nginxConfigProblems,
  type Observation,
  otlpTracePayload,
  PROMETHEUS_DATASOURCE,
  serviceStates,
  SPAN_ACCEPTED,
  STACK_SERVICES,
  STATIC_BURST,
  TEMPO_DATASOURCE,
  uidsOf,
  upByJob,
} from './infra-smoke.ts';
import { negotiatedGroup, type TlsTarget } from '../tls/negotiated-group.ts';

const SCRATCH = '.infra-smoke';
const LETSENCRYPT = path.join(SCRATCH, 'letsencrypt');
const CERTIFICATE_DIR = path.join(LETSENCRYPT, 'live', EDGE_HOST);
const COMPOSE = ['compose', '-p', 'infra-smoke', '-f', 'docker-compose.yml', '-f', 'docker-compose.prod.yml', '-f', 'docker-compose.smoke.yml'];
const UNUSED_VARIABLES = ['ALE_PERSONAL_EMAIL', 'TWITTER_BEARER_TOKEN', 'PERSONAL_GITHUB_TOKEN', 'ANALYTICS_SALT', 'GOOGLE_APP_USER', 'GOOGLE_APP_PASSWORD'];
const ADMIN_USER = 'smoke-admin';
const ADMIN_PASS = randomBytes(18).toString('hex');
const AUTHORIZATION = `Basic ${Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64')}`;
const PULL_ATTEMPTS = 3;
const SETTLE_TIMEOUT_MS = 240_000;
const POLL_INTERVAL_MS = 5_000;
const REQUEST_TIMEOUT_MS = 10_000;
const COLLECTOR_TRACES_URL = 'http://otel-collector:4318/v1/traces';
const TRACE_ID = randomBytes(16).toString('hex');
const SPAN_ID = randomBytes(8).toString('hex');

const composeEnv = {
  ...process.env,
  ...Object.fromEntries(UNUSED_VARIABLES.map((name) => [name, 'unused'])),
  REGISTRY: 'ghcr.io',
  IMAGE_NAME: 'aleromano92/aleromano.com',
  ADMIN_USER,
  ADMIN_PASS,
  TELEGRAM_BOT_TOKEN: 'smoke-token',
  TELEGRAM_CHAT_ID: '0',
};

interface Reply {
  status: number;
  body: string;
  cacheControl: string;
}

function run(args: readonly string[]): number {
  return spawnSync('docker', args, { env: composeEnv, stdio: ['ignore', 'inherit', 'inherit'] }).status ?? 1;
}

function capture(args: readonly string[]): string {
  return spawnSync('docker', args, { env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).stdout ?? '';
}

function nginxConfigTest(): string {
  const tested = spawnSync('docker', [...COMPOSE, 'exec', '-T', 'nginx', 'nginx', '-t'], { env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return `${tested.stdout ?? ''}${tested.stderr ?? ''}`;
}

function texts(dir: string, extension: RegExp): string[] {
  return readdirSync(dir)
    .filter((file) => extension.test(file))
    .map((file) => readFileSync(path.join(dir, file), 'utf8'));
}

function readExpectations(): Expectations {
  return expectationsFrom({
    datasources: texts('observability/grafana/provisioning/datasources', /\.ya?ml$/),
    dashboards: texts('observability/grafana/dashboards', /\.json$/),
    alerting: texts('observability/grafana/provisioning/alerting', /\.ya?ml$/),
    prometheus: readFileSync('observability/prometheus/prometheus.yml', 'utf8'),
  });
}

function writeThrowawayCertificate(): string {
  for (const dir of [CERTIFICATE_DIR, path.join(LETSENCRYPT, 'archive'), path.join(LETSENCRYPT, 'renewal'), path.join(SCRATCH, 'nginx-logs')]) {
    mkdirSync(dir, { recursive: true });
  }
  const certificate = path.join(CERTIFICATE_DIR, 'fullchain.pem');
  const created = spawnSync(
    'openssl',
    [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2',
      '-subj', `/CN=${EDGE_HOST}`,
      '-addext', `subjectAltName=DNS:${EDGE_HOST}`,
      '-keyout', path.join(CERTIFICATE_DIR, 'privkey.pem'),
      '-out', certificate,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] },
  );
  if (created.status !== 0) throw new Error(`openssl could not create the throwaway certificate:\n${created.stderr}`);
  copyFileSync(certificate, path.join(CERTIFICATE_DIR, 'chain.pem'));
  return readFileSync(certificate, 'utf8');
}

async function pullImages(): Promise<boolean> {
  for (let attempt = 1; attempt <= PULL_ATTEMPTS; attempt += 1) {
    if (run([...COMPOSE, 'pull', '--quiet', ...STACK_SERVICES]) === 0) return true;
    console.log(`docker compose pull failed (attempt ${attempt} of ${PULL_ATTEMPTS})`);
    await sleep(attempt * POLL_INTERVAL_MS);
  }
  return false;
}

function edge(ca: string): TlsTarget {
  return { host: '127.0.0.1', port: 443, servername: EDGE_HOST, ca };
}

function edgeRequest(method: string, route: string, ca: string, headers: Record<string, string> = {}): Promise<Reply> {
  return new Promise((resolve) => {
    const request = https.request(
      { method, host: '127.0.0.1', port: 443, servername: EDGE_HOST, path: route, ca, timeout: REQUEST_TIMEOUT_MS, headers: { host: EDGE_HOST, ...headers } },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk: string) => (body += chunk));
        response.on('end', () => resolve({ status: response.statusCode ?? 0, body, cacheControl: String(response.headers['cache-control'] ?? '') }));
      },
    );
    request.on('timeout', () => request.destroy(new Error('timeout')));
    request.on('error', () => resolve({ status: 0, body: '', cacheControl: '' }));
    request.end();
  });
}

function edgeGet(route: string, ca: string, headers: Record<string, string> = {}): Promise<Reply> {
  return edgeRequest('GET', route, ca, headers);
}

function burst(count: number, request: () => Promise<Reply>): Promise<Reply[]> {
  return Promise.all(Array.from({ length: count }, request));
}

async function dashboardLoadFailures(ca: string): Promise<string[]> {
  const asset = firstBuildAsset((await edgeGet('/admin/obs/login', ca)).body);
  if (asset === undefined) return ['the Grafana login page references no public/build script'];
  const assets = await burst(STATIC_BURST, () => edgeRequest('HEAD', `/admin/obs/${asset}`, ca));
  const api = await burst(API_BURST, () => grafanaGet('/api/health', ca));
  return [
    ...burstFailures(`static asset ${asset}`, assets.map((reply) => reply.status)),
    ...cachingFailures(assets[0]?.cacheControl ?? ''),
    ...burstFailures('Grafana API right after the asset burst', api.map((reply) => reply.status)),
  ];
}

function lenientJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function grafanaGet(route: string, ca: string): Promise<Reply> {
  return edgeGet(`/admin/obs${route}`, ca, { authorization: AUTHORIZATION });
}

async function grafana(route: string, ca: string): Promise<unknown> {
  const reply = await grafanaGet(route, ca);
  return reply.status === 200 ? lenientJson(reply.body) : undefined;
}

async function grafanaDatabase(ca: string): Promise<string> {
  const health = (await grafana('/api/health', ca)) as { database?: string } | undefined;
  return health?.database ?? 'no answer';
}

async function datasourceHealth(uid: string, ca: string): Promise<string> {
  const reply = await grafanaGet(`/api/datasources/uid/${uid}/health`, ca);
  const body = lenientJson(reply.body) as { status?: string; message?: string } | undefined;
  return body?.status === 'OK' ? 'OK' : `HTTP ${reply.status} ${body?.message ?? ''}`.trim();
}

function prometheus(query: string, ca: string): Promise<unknown> {
  return grafana(`/api/datasources/proxy/uid/${PROMETHEUS_DATASOURCE}/api/v1/query?query=${encodeURIComponent(query)}`, ca);
}

function sendSpanFromNginxContainer(): string {
  const curl = ['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '5', '-X', 'POST', COLLECTOR_TRACES_URL];
  const body = ['-H', 'Content-Type: application/json', '-d', otlpTracePayload(TRACE_ID, SPAN_ID, Date.now())];
  const sent = spawnSync('docker', [...COMPOSE, 'exec', '-T', 'nginx', ...curl, ...body], { env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return (sent.stdout ?? '').trim() || 'no answer';
}

let spanAccepted = false;

function collectorSpanStatus(): string {
  if (spanAccepted) return SPAN_ACCEPTED;
  const status = sendSpanFromNginxContainer();
  spanAccepted = status === SPAN_ACCEPTED;
  return status;
}

async function traceInTempo(ca: string): Promise<boolean> {
  return (await grafanaGet(`/api/datasources/proxy/uid/${TEMPO_DATASOURCE}/api/traces/${TRACE_ID}`, ca)).status === 200;
}

async function observe(expected: Expectations, ca: string): Promise<Observation> {
  const datasourceStatus: Record<string, string> = {};
  for (const uid of expected.datasourceUids) datasourceStatus[uid] = await datasourceHealth(uid, ca);
  return {
    hybridGroup: await negotiatedGroup(edge(ca), `${HYBRID_GROUP}:${CLASSICAL_GROUP}`),
    classicalGroup: await negotiatedGroup(edge(ca), CLASSICAL_GROUP),
    grafanaLoginStatus: (await edgeGet('/admin/obs/login', ca)).status,
    grafanaDatabase: await grafanaDatabase(ca),
    datasourceStatus,
    upByJob: upByJob(await prometheus('up', ca)),
    containersSeen: firstSampleValue(await prometheus('count(container_last_seen{name=~".+"})', ca)),
    dashboardUids: uidsOf(await grafana('/api/search?type=dash-db&limit=100', ca)),
    alertRuleUids: uidsOf(await grafana('/api/v1/provisioning/alert-rules', ca)),
    contactPoints: namesOf(await grafana('/api/v1/provisioning/contact-points', ca)),
    collectorSpanStatus: collectorSpanStatus(),
    traceInTempo: await traceInTempo(ca),
    serviceStates: serviceStates(capture([...COMPOSE, 'ps', '--all', '--format', 'json'])),
  };
}

async function settle(expected: Expectations, ca: string): Promise<string[]> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let failures = infraFailures(expected, await observe(expected, ca));
  while (failures.length > 0 && Date.now() < deadline) {
    console.log(`${failures.length} check(s) pending, first: ${failures[0]}`);
    await sleep(POLL_INTERVAL_MS);
    failures = infraFailures(expected, await observe(expected, ca));
  }
  return failures;
}

function finish(failures: readonly string[], expected: Expectations): never {
  if (failures.length > 0) {
    console.error(`Infra smoke test failed:\n${failures.map((failure) => `  ${failure}`).join('\n')}\n`);
    run([...COMPOSE, 'ps', '--all']);
    run([...COMPOSE, 'logs', '--no-color', '--tail', '60']);
  } else {
    console.log(
      `Infra smoke test passed: nginx loads its config without warnings and negotiates ${HYBRID_GROUP}, Grafana serves ${expected.dashboardUids.length} dashboards, ` +
        `${expected.alertRuleUids.length} alert rules and ${expected.datasourceUids.length} healthy datasources, ` +
        `Prometheus scrapes ${expected.scrapeJobs.join(', ')}, a span sent through the collector reaches Tempo, every service is running, ` +
        `and a burst of ${STATIC_BURST} asset requests plus ${API_BURST} API calls is served without a 429.`,
    );
  }
  run([...COMPOSE, 'down', '--volumes', '--remove-orphans']);
  process.exit(failures.length > 0 ? 1 : 0);
}

const expected = readExpectations();
const unchecked = emptyExpectations(expected);
if (unchecked.length > 0) finish([`nothing to check for: ${unchecked.join(', ')}`], expected);
const ca = writeThrowawayCertificate();
if (!(await pullImages())) finish(['docker compose pull failed'], expected);
if (run([...COMPOSE, 'up', '--detach', '--no-deps', ...STACK_SERVICES]) !== 0) finish(['docker compose up failed'], expected);
const unsettled = await settle(expected, ca);
finish([...unsettled, ...nginxConfigProblems(nginxConfigTest()), ...(await dashboardLoadFailures(ca))], expected);
