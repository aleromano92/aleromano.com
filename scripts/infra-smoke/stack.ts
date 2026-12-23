import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { EDGE_HOST, LOKI_DATASOURCE, otlpTracePayload, PROMETHEUS_DATASOURCE, TEMPO_DATASOURCE } from './infra-smoke.ts';
import type { TlsTarget } from '../tls/negotiated-group.ts';

export const SCRATCH = '.infra-smoke';
export const SMOKE_OVERRIDES = 'docker-compose.smoke.yml';
export const COMPOSE = ['compose', '-p', 'infra-smoke', '-f', 'docker-compose.yml', '-f', 'docker-compose.prod.yml', '-f', SMOKE_OVERRIDES];
export const POLL_INTERVAL_MS = 5_000;

const EDGE_ADDRESS = '127.0.0.1';
const EDGE_PORT = 18_443;
const LETSENCRYPT = path.join(SCRATCH, 'letsencrypt');
const CERTIFICATE_DIR = path.join(LETSENCRYPT, 'live', EDGE_HOST);
const UNUSED_VARIABLES = ['ALE_PERSONAL_EMAIL', 'TWITTER_BEARER_TOKEN', 'PERSONAL_GITHUB_TOKEN', 'ANALYTICS_SALT', 'GOOGLE_APP_USER', 'GOOGLE_APP_PASSWORD'];
const ADMIN_USER = 'smoke-admin';
const ADMIN_PASS = randomBytes(18).toString('hex');
const AUTHORIZATION = `Basic ${Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64')}`;
const PULL_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 10_000;
const COLLECTOR_TRACES_URL = 'http://otel-collector:4318/v1/traces';

const composeEnv = {
  ...process.env,
  ...Object.fromEntries(UNUSED_VARIABLES.map((name) => [name, 'unused'])),
  REGISTRY: 'ghcr.io',
  IMAGE_NAME: 'aleromano92/aleromano.com',
  ADMIN_USER,
  ADMIN_PASS,
  TELEGRAM_BOT_TOKEN: 'smoke-token',
  TELEGRAM_CHAT_ID: '0',
  SMOKE_EDGE: `${EDGE_ADDRESS}:${EDGE_PORT}`,
};

export interface Reply {
  status: number;
  body: string;
  cacheControl: string;
  retryAfter: string;
}

export function randomHex(bytes: number): string {
  return randomBytes(bytes).toString('hex');
}

export function run(args: readonly string[], cwd: string = process.cwd()): number {
  return spawnSync('docker', args, { cwd, env: composeEnv, stdio: ['ignore', 'inherit', 'inherit'] }).status ?? 1;
}

export function capture(args: readonly string[], cwd: string = process.cwd()): string {
  return spawnSync('docker', args, { cwd, env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).stdout ?? '';
}

export function captureWithErrors(args: readonly string[]): string {
  const result = spawnSync('docker', args, { env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return `${result.stdout ?? ''}${result.stderr ?? ''}`;
}

export function writeThrowawayCertificate(): string {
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

export async function pullImages(services: readonly string[], cwd: string = process.cwd()): Promise<boolean> {
  for (let attempt = 1; attempt <= PULL_ATTEMPTS; attempt += 1) {
    if (run([...COMPOSE, 'pull', '--quiet', ...services], cwd) === 0) return true;
    console.log(`docker compose pull failed (attempt ${attempt} of ${PULL_ATTEMPTS})`);
    await sleep(attempt * POLL_INTERVAL_MS);
  }
  return false;
}

export function edge(ca: string): TlsTarget {
  return { host: EDGE_ADDRESS, port: EDGE_PORT, servername: EDGE_HOST, ca };
}

export function edgeRequest(method: string, route: string, ca: string, headers: Record<string, string> = {}): Promise<Reply> {
  return new Promise((resolve) => {
    const request = https.request(
      { method, host: EDGE_ADDRESS, port: EDGE_PORT, servername: EDGE_HOST, path: route, ca, timeout: REQUEST_TIMEOUT_MS, headers: { host: EDGE_HOST, ...headers } },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk: string) => (body += chunk));
        response.on('end', () => resolve({ status: response.statusCode ?? 0, body, cacheControl: String(response.headers['cache-control'] ?? ''), retryAfter: String(response.headers['retry-after'] ?? '') }));
      },
    );
    request.on('timeout', () => request.destroy(new Error('timeout')));
    request.on('error', () => resolve({ status: 0, body: '', cacheControl: '', retryAfter: '' }));
    request.end();
  });
}

export function edgeGet(route: string, ca: string, headers: Record<string, string> = {}): Promise<Reply> {
  return edgeRequest('GET', route, ca, headers);
}

export function lenientJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

export function grafanaGet(route: string, ca: string): Promise<Reply> {
  return edgeGet(`/admin/obs${route}`, ca, { authorization: AUTHORIZATION });
}

export async function grafana(route: string, ca: string): Promise<unknown> {
  const reply = await grafanaGet(route, ca);
  return reply.status === 200 ? lenientJson(reply.body) : undefined;
}

function instantQuery(datasource: string, apiPath: string, query: string, at?: number): string {
  const time = at === undefined ? '' : `&time=${at}`;
  return `/api/datasources/proxy/uid/${datasource}${apiPath}?query=${encodeURIComponent(query)}${time}`;
}

export function prometheus(query: string, ca: string, at?: number): Promise<unknown> {
  return grafana(instantQuery(PROMETHEUS_DATASOURCE, '/api/v1/query', query, at), ca);
}

export function loki(query: string, ca: string, at?: number): Promise<unknown> {
  return grafana(instantQuery(LOKI_DATASOURCE, '/loki/api/v1/query', query, at), ca);
}

export async function traceFound(traceId: string, ca: string): Promise<boolean> {
  return (await grafanaGet(`/api/datasources/proxy/uid/${TEMPO_DATASOURCE}/api/traces/${traceId}`, ca)).status === 200;
}

export function sendSpan(traceId: string, cwd: string = process.cwd()): string {
  const curl = ['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '5', '-X', 'POST', COLLECTOR_TRACES_URL];
  const body = ['-H', 'Content-Type: application/json', '-d', otlpTracePayload(traceId, randomHex(8), Date.now())];
  const sent = spawnSync('docker', [...COMPOSE, 'exec', '-T', 'nginx', ...curl, ...body], { cwd, env: composeEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return (sent.stdout ?? '').trim() || 'no answer';
}
