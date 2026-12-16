import { parse } from 'yaml';

export const EDGE_HOST = 'aleromano.com';
export const HYBRID_GROUP = 'X25519MLKEM768';
export const CLASSICAL_GROUP = 'X25519';
export const PROMETHEUS_DATASOURCE = 'prometheus';
export const TEMPO_DATASOURCE = 'tempo';
export const LOKI_DATASOURCE = 'loki';
export const SPAN_ACCEPTED = '200';
export const PROBE_SERVICE = 'infra-smoke';
export const SPAN_METRIC_CALLS = `sum(traces_spanmetrics_calls_total{service="${PROBE_SERVICE}"})`;
export const STATIC_BURST = 200;
export const API_BURST = 60;
export const STACK_SERVICES = [
  'nginx',
  'grafana',
  'prometheus',
  'node_exporter',
  'cadvisor',
  'loki',
  'tempo',
  'promtail',
  'otel-collector',
];

export interface ProvisioningFiles {
  datasources: readonly string[];
  dashboards: readonly string[];
  alerting: readonly string[];
  prometheus: string;
}

export interface Expectations {
  datasourceUids: string[];
  dashboardUids: string[];
  alertRuleUids: string[];
  contactPoints: string[];
  scrapeJobs: string[];
}

export interface Observation {
  hybridGroup: string;
  classicalGroup: string;
  grafanaLoginStatus: number;
  grafanaDatabase: string;
  datasourceStatus: Record<string, string>;
  upByJob: Record<string, number>;
  containersSeen: number;
  dashboardUids: string[];
  alertRuleUids: string[];
  contactPoints: string[];
  collectorSpanStatus: string;
  traceInTempo: boolean;
  spanMetricCalls: number;
  serviceStates: Record<string, string>;
}

export interface Seed {
  from: string;
  at: number;
  traceId: string | undefined;
  hadMetrics: boolean;
  hadLogs: boolean;
}

export interface AfterUpgrade {
  seedTraceFound: boolean;
  metricsAtSeed: number;
  logsAtSeed: number;
}

type Loose = Record<string, unknown>;

function isRecord(value: unknown): value is Loose {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function records(value: unknown): Loose[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function strings(items: readonly Loose[], key: string): string[] {
  return items.map((item) => item[key]).filter((value): value is string => typeof value === 'string');
}

function yamlList(text: string, key: string): Loose[] {
  const document: unknown = parse(text);
  return isRecord(document) ? records(document[key]) : [];
}

function jsonRecord(text: string): Loose {
  const document: unknown = JSON.parse(text);
  return isRecord(document) ? document : {};
}

export function expectationsFrom(files: ProvisioningFiles): Expectations {
  return {
    datasourceUids: files.datasources.flatMap((text) => strings(yamlList(text, 'datasources'), 'uid')),
    dashboardUids: strings(files.dashboards.map(jsonRecord), 'uid'),
    alertRuleUids: files.alerting.flatMap((text) =>
      strings(
        yamlList(text, 'groups').flatMap((group) => records(group.rules)),
        'uid',
      ),
    ),
    contactPoints: files.alerting.flatMap((text) => strings(yamlList(text, 'contactPoints'), 'name')),
    scrapeJobs: strings(yamlList(files.prometheus, 'scrape_configs'), 'job_name'),
  };
}

export function emptyExpectations(expected: Expectations): string[] {
  return Object.entries(expected)
    .filter(([, values]) => values.length === 0)
    .map(([name]) => name);
}

export function uidsOf(payload: unknown): string[] {
  return strings(records(payload), 'uid');
}

export function namesOf(payload: unknown): string[] {
  return strings(records(payload), 'name');
}

function samples(payload: unknown): Loose[] {
  const data = isRecord(payload) ? payload.data : undefined;
  return isRecord(data) ? records(data.result) : [];
}

function sampleValue(sample: Loose): number {
  return Array.isArray(sample.value) ? Number(sample.value[1]) : Number.NaN;
}

function sampleJob(sample: Loose): string {
  return isRecord(sample.metric) ? String(sample.metric.job) : '';
}

export function upByJob(payload: unknown): Record<string, number> {
  return Object.fromEntries(samples(payload).map((sample) => [sampleJob(sample), sampleValue(sample)]));
}

export function firstSampleValue(payload: unknown): number {
  const [sample] = samples(payload);
  return sample === undefined ? 0 : sampleValue(sample);
}

function composeRows(composePs: string): Loose[] {
  const trimmed = composePs.trim();
  if (trimmed === '') return [];
  if (trimmed.startsWith('[')) return records(JSON.parse(trimmed));
  return records(trimmed.split('\n').map((line) => JSON.parse(line) as unknown));
}

export function serviceStates(composePs: string): Record<string, string> {
  return Object.fromEntries(composeRows(composePs).map((row) => [String(row.Service), String(row.State)]));
}

const NGINX_CONFIG_PROBLEM = /\[(warn|error|crit|alert|emerg)\]/;

export function nginxConfigProblems(testOutput: string): string[] {
  const problems = testOutput
    .split('\n')
    .filter((line) => NGINX_CONFIG_PROBLEM.test(line))
    .map((line) => `nginx -t: ${line.trim()}`);
  return testOutput.includes('test is successful') ? problems : [...problems, 'nginx -t did not report a successful test'];
}

function unless(ok: boolean, failure: string): string[] {
  return ok ? [] : [failure];
}

export interface Answer {
  status: number;
  body: string;
  retryAfter: string;
}

export interface AwayProbe {
  englishVisit: Answer;
  italianVisit: Answer;
  apiCall: Answer;
  fontStatus: number;
}

const AWAY_MARKER = 'data-away';

function awayVisitFailures(label: string, language: string, visit: Answer): string[] {
  return [
    ...unless(visit.status === 503, `${label} while the app is down → ${visit.status}, not 503`),
    ...unless(visit.retryAfter !== '', `${label} while the app is down carries no Retry-After`),
    ...unless(visit.body.includes(AWAY_MARKER) && visit.body.includes(`<html lang="${language}"`), `${label} while the app is down does not show the away page in "${language}"`),
  ];
}

export function awayFailures(seen: AwayProbe): string[] {
  return [
    ...awayVisitFailures('a visit to /', 'en', seen.englishVisit),
    ...awayVisitFailures('a visit to /it/blog', 'it', seen.italianVisit),
    ...unless(seen.apiCall.status === 503 && !seen.apiCall.body.includes(AWAY_MARKER), `a call that does not accept HTML got ${seen.apiCall.status} ${seen.apiCall.body.includes(AWAY_MARKER) ? 'with' : 'without'} the away page, not a bare 503`),
    ...unless(seen.fontStatus === 200, `the away page’s font → ${seen.fontStatus}`),
  ];
}

export function firstBuildAsset(page: string): string | undefined {
  return /public\/build\/[\w.~-]+\.js/.exec(page)?.[0];
}

export function burstFailures(label: string, statuses: readonly number[]): string[] {
  const rejected = statuses.filter((status) => status !== 200);
  const seen = [...new Set(rejected)].join(', ');
  return unless(rejected.length === 0, `${label}: ${rejected.length} of ${statuses.length} burst requests did not return 200 (got ${seen})`);
}

export function cachingFailures(cacheControl: string): string[] {
  const cacheable = /max-age=[1-9]/.test(cacheControl) && !/no-store|no-cache/.test(cacheControl);
  return unless(cacheable, `static assets are not cacheable: Cache-Control is "${cacheControl}"`);
}

function missing(label: string, expected: readonly string[], actual: readonly string[]): string[] {
  const absent = expected.filter((item) => !actual.includes(item));
  return unless(absent.length === 0, `${label} missing: ${absent.join(', ')}`);
}

function edgeFailures(seen: Observation): string[] {
  return [
    ...unless(seen.hybridGroup === HYBRID_GROUP, `TLS: a client offering ${HYBRID_GROUP} first negotiated ${seen.hybridGroup}`),
    ...unless(seen.classicalGroup === CLASSICAL_GROUP, `TLS: a classical-only client negotiated ${seen.classicalGroup}`),
    ...unless(seen.grafanaLoginStatus === 200, `GET /admin/obs/login through nginx → ${seen.grafanaLoginStatus}`),
  ];
}

function grafanaFailures(expected: Expectations, seen: Observation): string[] {
  const unhealthy = expected.datasourceUids
    .filter((uid) => seen.datasourceStatus[uid] !== 'OK')
    .map((uid) => `datasource ${uid} health: ${seen.datasourceStatus[uid] ?? 'no answer'}`);
  return [
    ...unless(seen.grafanaDatabase === 'ok', `Grafana database: ${seen.grafanaDatabase}`),
    ...unhealthy,
    ...missing('dashboards', expected.dashboardUids, seen.dashboardUids),
    ...missing('alert rules', expected.alertRuleUids, seen.alertRuleUids),
    ...missing('contact points', expected.contactPoints, seen.contactPoints),
  ];
}

function metricsFailures(expected: Expectations, seen: Observation): string[] {
  const down = expected.scrapeJobs.filter((job) => seen.upByJob[job] !== 1).map((job) => `Prometheus target ${job} is not up`);
  return [...down, ...unless(seen.containersSeen > 0, 'cAdvisor reports no Docker containers')];
}

export function otlpTracePayload(traceId: string, spanId: string, nowMs: number): string {
  const span = {
    traceId,
    spanId,
    name: 'infra-smoke probe',
    kind: 1,
    startTimeUnixNano: `${nowMs}000000`,
    endTimeUnixNano: `${nowMs + 1}000000`,
  };
  return JSON.stringify({
    resourceSpans: [
      {
        resource: { attributes: [{ key: 'service.name', value: { stringValue: PROBE_SERVICE } }] },
        scopeSpans: [{ scope: { name: PROBE_SERVICE }, spans: [span] }],
      },
    ],
  });
}

function traceFailures(seen: Observation): string[] {
  return [
    ...unless(seen.collectorSpanStatus === SPAN_ACCEPTED, `OTLP span sent to the collector from another container → ${seen.collectorSpanStatus}`),
    ...unless(seen.traceInTempo, 'the span sent through the collector has not reached Tempo'),
    ...unless(seen.spanMetricCalls >= 1, 'the span sent through the collector has not become a request metric in Prometheus'),
  ];
}

function serviceFailures(seen: Observation): string[] {
  return STACK_SERVICES.filter((service) => seen.serviceStates[service] !== 'running').map(
    (service) => `service ${service} is ${seen.serviceStates[service] ?? 'absent'}`,
  );
}

export function infraFailures(expected: Expectations, seen: Observation): string[] {
  return [
    ...edgeFailures(seen),
    ...grafanaFailures(expected, seen),
    ...metricsFailures(expected, seen),
    ...traceFailures(seen),
    ...serviceFailures(seen),
  ];
}

const STACK_PATHS = /^(docker-compose[^/]*\.ya?ml|observability\/|nginx\/)/;

export function touchesTheStack(changedFiles: readonly string[]): boolean {
  return changedFiles.some((file) => STACK_PATHS.test(file));
}

export function seedIsComplete(seed: Seed): boolean {
  return seed.traceId !== undefined && seed.hadMetrics && seed.hadLogs;
}

export function seededData(seed: Seed): string[] {
  return [...(seed.traceId === undefined ? [] : ['a trace']), ...(seed.hadMetrics ? ['metrics'] : []), ...(seed.hadLogs ? ['logs'] : [])];
}

export function upgradeFailures(seed: Seed | undefined, seen: AfterUpgrade): string[] {
  if (seed === undefined) return [];
  return [
    ...unless(seed.traceId === undefined || seen.seedTraceFound, `a trace stored by the version at ${seed.from} is not found after the upgrade`),
    ...unless(!seed.hadMetrics || seen.metricsAtSeed >= 1, `metrics scraped by the version at ${seed.from} are gone after the upgrade`),
    ...unless(!seed.hadLogs || seen.logsAtSeed >= 1, `logs stored by the version at ${seed.from} are gone after the upgrade`),
  ];
}

export function upgradeSummary(seed: Seed | undefined): string {
  if (seed === undefined) return 'there was no upgrade to check';
  const kept = seededData(seed);
  return kept.length === 0 ? `the version at ${seed.from} stored nothing to check an upgrade against` : `an upgrade from ${seed.from} kept ${kept.join(', ')}`;
}
