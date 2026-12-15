import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  type AwayProbe,
  awayFailures,
  burstFailures,
  cachingFailures,
  emptyExpectations,
  expectationsFrom,
  firstBuildAsset,
  firstSampleValue,
  infraFailures,
  namesOf,
  nginxConfigProblems,
  otlpTracePayload,
  type Seed,
  seededData,
  seedIsComplete,
  touchesTheStack,
  upgradeFailures,
  upgradeSummary,
  type Expectations,
  type Observation,
  serviceStates,
  SPAN_METRIC_CALLS,
  STACK_SERVICES,
  uidsOf,
  upByJob,
} from './infra-smoke.ts';

const expected: Expectations = {
  datasourceUids: ['prometheus', 'loki'],
  dashboardUids: ['vps-usage'],
  alertRuleUids: ['vps-disk-warning-75'],
  contactPoints: ['telegram-disk-alerts'],
  scrapeJobs: ['prometheus', 'cadvisor'],
};

const healthy: Observation = {
  hybridGroup: 'X25519MLKEM768',
  classicalGroup: 'X25519',
  grafanaLoginStatus: 200,
  grafanaDatabase: 'ok',
  datasourceStatus: { prometheus: 'OK', loki: 'OK' },
  upByJob: { prometheus: 1, cadvisor: 1 },
  containersSeen: 9,
  dashboardUids: ['vps-usage', 'extra'],
  alertRuleUids: ['vps-disk-warning-75'],
  contactPoints: ['telegram-disk-alerts'],
  collectorSpanStatus: '200',
  traceInTempo: true,
  spanMetricCalls: 1,
  serviceStates: Object.fromEntries(STACK_SERVICES.map((service) => [service, 'running'])),
};

function texts(dir: string, extension: RegExp): string[] {
  return readdirSync(dir)
    .filter((file) => extension.test(file))
    .map((file) => readFileSync(path.join(dir, file), 'utf8'));
}

describe('expectationsFrom', () => {
  it('reads uids, names and jobs out of provisioning files', () => {
    const files = {
      datasources: ['datasources:\n  - name: Prometheus\n    uid: prometheus\n', 'datasources:\n  - name: Loki\n    uid: loki\n'],
      dashboards: ['{"uid":"vps-usage","title":"VPS Usage"}'],
      alerting: [
        'contactPoints:\n  - name: telegram-disk-alerts\ngroups:\n  - name: disk\n    rules:\n      - uid: vps-disk-warning-75\n      - uid: vps-disk-error-93\n',
      ],
      prometheus: 'scrape_configs:\n  - job_name: prometheus\n  - job_name: cadvisor\n',
    };
    expect(expectationsFrom(files)).toEqual({
      datasourceUids: ['prometheus', 'loki'],
      dashboardUids: ['vps-usage'],
      alertRuleUids: ['vps-disk-warning-75', 'vps-disk-error-93'],
      contactPoints: ['telegram-disk-alerts'],
      scrapeJobs: ['prometheus', 'cadvisor'],
    });
  });

  it('yields nothing for files without the expected keys', () => {
    const files = { datasources: ['apiVersion: 1\n'], dashboards: ['[]'], alerting: [''], prometheus: 'global: {}\n' };
    expect(emptyExpectations(expectationsFrom(files))).toEqual([
      'datasourceUids',
      'dashboardUids',
      'alertRuleUids',
      'contactPoints',
      'scrapeJobs',
    ]);
  });

  it('finds something to check in every part of the real provisioning', () => {
    const real = expectationsFrom({
      datasources: texts('observability/grafana/provisioning/datasources', /\.ya?ml$/),
      dashboards: texts('observability/grafana/dashboards', /\.json$/),
      alerting: texts('observability/grafana/provisioning/alerting', /\.ya?ml$/),
      prometheus: readFileSync('observability/prometheus/prometheus.yml', 'utf8'),
    });
    expect(emptyExpectations(real)).toEqual([]);
    expect(real.datasourceUids).toEqual(expect.arrayContaining(['prometheus', 'loki', 'tempo']));
    expect(real.scrapeJobs).toContain('cadvisor');
  });
});

describe('Grafana and Prometheus payloads', () => {
  it('lists uids and names, ignoring entries without them', () => {
    expect(uidsOf([{ uid: 'a' }, { title: 'no uid' }, 'junk', { uid: 'b' }])).toEqual(['a', 'b']);
    expect(namesOf([{ name: 'telegram' }, { uid: 'x' }])).toEqual(['telegram']);
  });

  it('treats a missing or malformed payload as empty', () => {
    expect(uidsOf(undefined)).toEqual([]);
    expect(namesOf({ message: 'Unauthorized' })).toEqual([]);
    expect(upByJob(undefined)).toEqual({});
    expect(firstSampleValue({ data: { result: [] } })).toBe(0);
  });

  it('maps each scrape job to its up value', () => {
    const payload = {
      status: 'success',
      data: {
        resultType: 'vector',
        result: [
          { metric: { job: 'prometheus' }, value: [1765000000, '1'] },
          { metric: { job: 'cadvisor' }, value: [1765000000, '0'] },
        ],
      },
    };
    expect(upByJob(payload)).toEqual({ prometheus: 1, cadvisor: 0 });
  });

  it('reads the value of a single-sample query', () => {
    expect(firstSampleValue({ data: { result: [{ metric: {}, value: [1765000000, '12'] }] } })).toBe(12);
  });
});

describe('serviceStates', () => {
  it('reads one JSON object per line', () => {
    const output = '{"Service":"nginx","State":"running"}\n{"Service":"grafana","State":"restarting"}\n';
    expect(serviceStates(output)).toEqual({ nginx: 'running', grafana: 'restarting' });
  });

  it('reads a JSON array', () => {
    expect(serviceStates('[{"Service":"loki","State":"exited"}]')).toEqual({ loki: 'exited' });
  });

  it('reads empty output as no services', () => {
    expect(serviceStates('\n')).toEqual({});
  });
});

describe('nginxConfigProblems', () => {
  const ok = 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n';

  it('accepts a clean, successful config test', () => {
    expect(nginxConfigProblems(ok)).toEqual([]);
  });

  it('reports a deprecation warning even when the test succeeds', () => {
    const warning = 'nginx: [warn] the "listen ... http2" directive is deprecated, use the "http2" directive instead in /etc/nginx/conf.d/default.conf:40';
    expect(nginxConfigProblems(`${warning}\n${ok}`)).toEqual([`nginx -t: ${warning}`]);
  });

  it('reports a config that fails to load', () => {
    const fatal = 'nginx: [emerg] unknown directive "ssl_frobnicate" in /etc/nginx/conf.d/default.conf:55';
    expect(nginxConfigProblems(`${fatal}\nnginx: configuration file /etc/nginx/nginx.conf test failed\n`)).toEqual([
      `nginx -t: ${fatal}`,
      'nginx -t did not report a successful test',
    ]);
  });

  it('reports a test that produced no output, such as a stopped container', () => {
    expect(nginxConfigProblems('')).toEqual(['nginx -t did not report a successful test']);
  });
});

describe('a dashboard-sized burst', () => {
  it('finds the first build script the Grafana page references', () => {
    const page = '{"jsFiles":[{"filePath":"public/build/runtime.f6bd22711abefe1a.js","integrity":"sha384-x"},{"filePath":"public/build/app.5d4e.js"}]}';
    expect(firstBuildAsset(page)).toBe('public/build/runtime.f6bd22711abefe1a.js');
  });

  it('finds nothing in a page without build scripts', () => {
    expect(firstBuildAsset('<html><body>502 Bad Gateway</body></html>')).toBeUndefined();
  });

  it('accepts a burst in which every request is served', () => {
    expect(burstFailures('static asset public/build/runtime.js', [200, 200, 200])).toEqual([]);
  });

  it('reports how many burst requests were rate limited', () => {
    expect(burstFailures('static asset public/build/runtime.js', [200, 429, 429, 200, 503])).toEqual([
      'static asset public/build/runtime.js: 3 of 5 burst requests did not return 200 (got 429, 503)',
    ]);
  });

  it('accepts the long-lived caching Grafana asks for', () => {
    expect(cachingFailures('public, max-age=31536000')).toEqual([]);
  });

  it('rejects assets that a proxy header makes uncacheable', () => {
    const both = 'public, max-age=31536000, no-store, no-cache, must-revalidate';
    expect(cachingFailures(both)).toEqual([`static assets are not cacheable: Cache-Control is "${both}"`]);
  });

  it('rejects assets without any cache lifetime', () => {
    expect(cachingFailures('')).toEqual(['static assets are not cacheable: Cache-Control is ""']);
  });
});

describe('otlpTracePayload', () => {
  it('wraps one span with the given ids in an OTLP/HTTP JSON body', () => {
    const body = JSON.parse(otlpTracePayload('0af7651916cd43dd8448eb211c80319c', 'b7ad6b7169203331', 1_796_650_000_000));
    const [span] = body.resourceSpans[0].scopeSpans[0].spans;
    expect(span.traceId).toBe('0af7651916cd43dd8448eb211c80319c');
    expect(span.spanId).toBe('b7ad6b7169203331');
    expect(span.startTimeUnixNano).toBe('1796650000000000000');
    expect(span.endTimeUnixNano).toBe('1796650000001000000');
    expect(body.resourceSpans[0].resource.attributes).toEqual([{ key: 'service.name', value: { stringValue: 'infra-smoke' } }]);
  });
});

describe('infraFailures', () => {
  it('passes a healthy stack', () => {
    expect(infraFailures(expected, healthy)).toEqual([]);
  });

  it('fails when the edge falls back to a classical key exchange', () => {
    expect(infraFailures(expected, { ...healthy, hybridGroup: 'X25519' })).toEqual([
      'TLS: a client offering X25519MLKEM768 first negotiated X25519',
    ]);
  });

  it('fails when a classical-only client can no longer connect', () => {
    expect(infraFailures(expected, { ...healthy, classicalGroup: 'error: handshake failure' })).toEqual([
      'TLS: a classical-only client negotiated error: handshake failure',
    ]);
  });

  it('fails when Grafana is not reachable under its nginx sub-path', () => {
    expect(infraFailures(expected, { ...healthy, grafanaLoginStatus: 502, grafanaDatabase: 'no answer' })).toEqual([
      'GET /admin/obs/login through nginx → 502',
      'Grafana database: no answer',
    ]);
  });

  it('names each unhealthy or unanswered datasource', () => {
    expect(infraFailures(expected, { ...healthy, datasourceStatus: { prometheus: 'HTTP 500 connection refused' } })).toEqual([
      'datasource prometheus health: HTTP 500 connection refused',
      'datasource loki health: no answer',
    ]);
  });

  it('names provisioning that did not load', () => {
    expect(infraFailures(expected, { ...healthy, dashboardUids: [], alertRuleUids: [], contactPoints: [] })).toEqual([
      'dashboards missing: vps-usage',
      'alert rules missing: vps-disk-warning-75',
      'contact points missing: telegram-disk-alerts',
    ]);
  });

  it('fails when a scrape target is down or cAdvisor sees no containers', () => {
    expect(infraFailures(expected, { ...healthy, upByJob: { prometheus: 1, cadvisor: 0 }, containersSeen: 0 })).toEqual([
      'Prometheus target cadvisor is not up',
      'cAdvisor reports no Docker containers',
    ]);
  });

  it('fails when the collector refuses a span from another container', () => {
    expect(infraFailures(expected, { ...healthy, collectorSpanStatus: '000', traceInTempo: false, spanMetricCalls: 0 })).toEqual([
      'OTLP span sent to the collector from another container → 000',
      'the span sent through the collector has not reached Tempo',
      'the span sent through the collector has not become a request metric in Prometheus',
    ]);
  });

  it('fails when Tempo stores the span and writes no request metric from it', () => {
    expect(infraFailures(expected, { ...healthy, spanMetricCalls: 0 })).toEqual([
      'the span sent through the collector has not become a request metric in Prometheus',
    ]);
  });

  it('counts the requests of the service that sends the probe span', () => {
    const probe = JSON.parse(otlpTracePayload('0af7651916cd43dd8448eb211c80319c', 'b7ad6b7169203331', 0));
    const service: string = probe.resourceSpans[0].resource.attributes[0].value.stringValue;

    expect(SPAN_METRIC_CALLS).toContain(`service="${service}"`);
  });

  it('fails when the collector accepts a span that never reaches Tempo', () => {
    expect(infraFailures(expected, { ...healthy, traceInTempo: false })).toEqual([
      'the span sent through the collector has not reached Tempo',
    ]);
  });

  it('names services that are not running', () => {
    const states: Record<string, string> = { ...healthy.serviceStates, promtail: 'restarting' };
    delete states['otel-collector'];
    expect(infraFailures(expected, { ...healthy, serviceStates: states })).toEqual([
      'service promtail is restarting',
      'service otel-collector is absent',
    ]);
  });
});

describe('upgrading from the previous version', () => {
  const seed: Seed = { from: 'HEAD^1', at: 1_796_650_000, traceId: '0af7651916cd43dd8448eb211c80319c', hadMetrics: true, hadLogs: true };
  const kept = { seedTraceFound: true, metricsAtSeed: 3, logsAtSeed: 120 };

  it('is only worth checking when the stack changed', () => {
    expect(touchesTheStack(['src/pages/index.astro', 'package-lock.json', ''])).toBe(false);
    expect(touchesTheStack(['docker-compose.prod.yml'])).toBe(true);
    expect(touchesTheStack(['observability/tempo/config.yml'])).toBe(true);
    expect(touchesTheStack(['nginx/prod.conf'])).toBe(true);
  });

  it('waits until the previous version has stored a trace, metrics and logs', () => {
    expect(seedIsComplete(seed)).toBe(true);
    expect(seedIsComplete({ ...seed, traceId: undefined })).toBe(false);
    expect(seedIsComplete({ ...seed, hadLogs: false })).toBe(false);
  });

  it('passes when everything stored before is still readable', () => {
    expect(upgradeFailures(seed, kept)).toEqual([]);
    expect(upgradeSummary(seed)).toBe('an upgrade from HEAD^1 kept a trace, metrics, logs');
  });

  it('names each kind of data the upgrade lost', () => {
    expect(upgradeFailures(seed, { seedTraceFound: false, metricsAtSeed: 0, logsAtSeed: 0 })).toEqual([
      'a trace stored by the version at HEAD^1 is not found after the upgrade',
      'metrics scraped by the version at HEAD^1 are gone after the upgrade',
      'logs stored by the version at HEAD^1 are gone after the upgrade',
    ]);
  });

  it('does not ask for data the previous version never stored', () => {
    const partial: Seed = { ...seed, traceId: undefined, hadLogs: false };
    expect(seededData(partial)).toEqual(['metrics']);
    expect(upgradeFailures(partial, { seedTraceFound: false, metricsAtSeed: 3, logsAtSeed: 0 })).toEqual([]);
    expect(upgradeSummary(partial)).toBe('an upgrade from HEAD^1 kept metrics');
  });

  it('checks nothing when there was no previous version to start', () => {
    expect(upgradeFailures(undefined, { seedTraceFound: false, metricsAtSeed: 0, logsAtSeed: 0 })).toEqual([]);
    expect(upgradeSummary(undefined)).toBe('there was no upgrade to check');
    expect(upgradeSummary({ ...seed, traceId: undefined, hadMetrics: false, hadLogs: false })).toBe(
      'the version at HEAD^1 stored nothing to check an upgrade against',
    );
  });
});

describe('awayFailures', () => {
  const page = (language: string) => ({ status: 503, retryAfter: '5', body: `<html lang="${language}"><main data-away></main></html>` });
  const working: AwayProbe = { englishVisit: page('en'), italianVisit: page('it'), apiCall: { status: 503, retryAfter: '5', body: '503 Service Temporarily Unavailable' }, fontStatus: 200 };

  it('passes when visits get the away page and other calls a bare 503', () => {
    expect(awayFailures(working)).toEqual([]);
  });

  it('fails when a visit gets nginx’s bare error', () => {
    expect(awayFailures({ ...working, englishVisit: { status: 502, retryAfter: '', body: '502 Bad Gateway' } })).toEqual([
      'a visit to / while the app is down → 502, not 503',
      'a visit to / while the app is down carries no Retry-After',
      'a visit to / while the app is down does not show the away page in "en"',
    ]);
  });

  it('fails when an Italian address gets the English page', () => {
    expect(awayFailures({ ...working, italianVisit: page('en') })).toEqual(['a visit to /it/blog while the app is down does not show the away page in "it"']);
  });

  it('fails when a call that wants data gets the page, or another status', () => {
    expect(awayFailures({ ...working, apiCall: page('en') })).toEqual(['a call that does not accept HTML got 503 with the away page, not a bare 503']);
    expect(awayFailures({ ...working, apiCall: { ...working.apiCall, status: 502 } })).toEqual(['a call that does not accept HTML got 502 without the away page, not a bare 503']);
  });

  it('fails when the font is not served', () => {
    expect(awayFailures({ ...working, fontStatus: 404 })).toEqual(['the away page’s font → 404']);
  });
});
