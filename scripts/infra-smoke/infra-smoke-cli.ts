import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  API_BURST,
  awayFailures,
  burstFailures,
  cachingFailures,
  CLASSICAL_GROUP,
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
  type Seed,
  serviceStates,
  SPAN_ACCEPTED,
  SPAN_METRIC_CALLS,
  STACK_SERVICES,
  STATIC_BURST,
  uidsOf,
  upByJob,
  upgradeFailures,
  upgradeSummary,
} from './infra-smoke.ts';
import { afterUpgrade, seedPreviousVersion } from './previous-version.ts';
import {
  capture,
  captureWithErrors,
  COMPOSE,
  edge,
  edgeGet,
  edgeRequest,
  grafana,
  grafanaGet,
  lenientJson,
  POLL_INTERVAL_MS,
  prometheus,
  pullImages,
  randomHex,
  type Reply,
  run,
  sendSpan,
  traceFound,
  writeThrowawayCertificate,
} from './stack.ts';
import { negotiatedGroup } from '../tls/negotiated-group.ts';

const SETTLE_TIMEOUT_MS = 240_000;
const TRACE_ID = randomHex(16);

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

async function awayPageFailures(ca: string): Promise<string[]> {
  const visitor = { accept: 'text/html,application/xhtml+xml' };
  return awayFailures({
    englishVisit: await edgeGet('/', ca, visitor),
    italianVisit: await edgeGet('/it/blog', ca, visitor),
    apiCall: await edgeGet('/', ca, { accept: 'application/json' }),
    fontStatus: (await edgeGet('/away/fraunces.woff2', ca)).status,
  });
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

let spanAccepted = false;

function collectorSpanStatus(spanIsCounted: boolean): string {
  if (spanAccepted && spanIsCounted) return SPAN_ACCEPTED;
  const status = sendSpan(TRACE_ID);
  spanAccepted = spanAccepted || status === SPAN_ACCEPTED;
  return spanAccepted ? SPAN_ACCEPTED : status;
}

async function observe(expected: Expectations, ca: string): Promise<Observation> {
  const datasourceStatus: Record<string, string> = {};
  for (const uid of expected.datasourceUids) datasourceStatus[uid] = await datasourceHealth(uid, ca);
  const spanMetricCalls = firstSampleValue(await prometheus(SPAN_METRIC_CALLS, ca));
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
    collectorSpanStatus: collectorSpanStatus(spanMetricCalls >= 1),
    traceInTempo: await traceFound(TRACE_ID, ca),
    spanMetricCalls,
    serviceStates: serviceStates(capture([...COMPOSE, 'ps', '--all', '--format', 'json'])),
  };
}

async function currentFailures(expected: Expectations, seed: Seed | undefined, ca: string): Promise<string[]> {
  return [...infraFailures(expected, await observe(expected, ca)), ...upgradeFailures(seed, await afterUpgrade(seed, ca))];
}

async function settle(expected: Expectations, seed: Seed | undefined, ca: string): Promise<string[]> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let failures = await currentFailures(expected, seed, ca);
  while (failures.length > 0 && Date.now() < deadline) {
    console.log(`${failures.length} check(s) pending, first: ${failures[0]}`);
    await sleep(POLL_INTERVAL_MS);
    failures = await currentFailures(expected, seed, ca);
  }
  return failures;
}

function finish(failures: readonly string[], expected: Expectations, seed?: Seed): never {
  if (failures.length > 0) {
    console.error(`Infra smoke test failed:\n${failures.map((failure) => `  ${failure}`).join('\n')}\n`);
    run([...COMPOSE, 'ps', '--all']);
    run([...COMPOSE, 'logs', '--no-color', '--tail', '60']);
  } else {
    console.log(
      `Infra smoke test passed: nginx loads its config without warnings and negotiates ${HYBRID_GROUP}, Grafana serves ${expected.dashboardUids.length} dashboards, ` +
        `${expected.alertRuleUids.length} alert rules and ${expected.datasourceUids.length} healthy datasources, ` +
        `Prometheus scrapes ${expected.scrapeJobs.join(', ')}, a span sent through the collector reaches Tempo and becomes a request metric in Prometheus, a visit while the app is down gets the away page with a 503, every service is running, ` +
        `a burst of ${STATIC_BURST} asset requests plus ${API_BURST} API calls is served without a 429, and ${upgradeSummary(seed)}.`,
    );
  }
  run([...COMPOSE, 'down', '--volumes', '--remove-orphans']);
  process.exit(failures.length > 0 ? 1 : 0);
}

const expected = readExpectations();
const unchecked = emptyExpectations(expected);
if (unchecked.length > 0) finish([`nothing to check for: ${unchecked.join(', ')}`], expected);
const ca = writeThrowawayCertificate();
const seed = await seedPreviousVersion(ca);
if (!(await pullImages(STACK_SERVICES))) finish(['docker compose pull failed'], expected);
if (run([...COMPOSE, 'up', '--detach', '--no-deps', ...STACK_SERVICES]) !== 0) finish(['docker compose up failed'], expected);
const unsettled = await settle(expected, seed, ca);
const configProblems = nginxConfigProblems(captureWithErrors([...COMPOSE, 'exec', '-T', 'nginx', 'nginx', '-t']));
finish([...unsettled, ...configProblems, ...(await dashboardLoadFailures(ca)), ...(await awayPageFailures(ca))], expected, seed);
