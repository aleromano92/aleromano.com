import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { firstPostPath, type RouteResult, SMOKE_ROUTES, smokeFailures } from './smoke.ts';

const PORT = process.env.SMOKE_PORT ?? '4399';
const BASE_URL = `http://127.0.0.1:${PORT}`;
const BOOT_TIMEOUT_MS = 20_000;

const server = spawn(
  process.execPath,
  ['--import=./observability/otel/node-register.mjs', './dist/server/entry.mjs'],
  {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT,
      ANALYTICS_SALT: process.env.ANALYTICS_SALT ?? 'smoke-test-salt',
      DATABASE_PATH: process.env.DATABASE_PATH ?? path.join(mkdtempSync(path.join(tmpdir(), 'smoke-')), 'smoke.db'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);

let log = '';
let exited = false;
server.stdout.on('data', (chunk: Buffer) => (log += chunk.toString()));
server.stderr.on('data', (chunk: Buffer) => (log += chunk.toString()));
server.on('exit', () => (exited = true));

async function get(route: string): Promise<{ status: number; body: string }> {
  const response = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' });
  return { status: response.status, body: await response.text() };
}

async function waitForBoot(): Promise<boolean> {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline && !exited) {
    try {
      await get('/robots.txt');
      return true;
    } catch {
      await sleep(250);
    }
  }
  return false;
}

async function visitAll(): Promise<RouteResult[]> {
  const results: RouteResult[] = [];
  const pages = new Map<string, string>();
  for (const route of SMOKE_ROUTES) {
    const { status, body } = await get(route);
    results.push({ path: route, status });
    pages.set(route, body);
  }
  const posts = [firstPostPath(pages.get('/blog') ?? '', '/posts/'), firstPostPath(pages.get('/it/blog') ?? '', '/posts/it/')];
  for (const post of posts) {
    if (post === undefined) continue;
    results.push({ path: post, status: (await get(post)).status });
  }
  return results;
}

function finish(failures: readonly string[], results: readonly RouteResult[]): never {
  server.kill();
  if (failures.length > 0) {
    console.error(`Smoke test failed:\n${failures.map((failure) => `  ${failure}`).join('\n')}\n\nServer log:\n${log}`);
    process.exit(1);
  }
  console.log(`Smoke test passed: ${results.map((result) => result.path).join(' ')} → 200, server log clean.`);
  process.exit(0);
}

if (!(await waitForBoot())) finish([`server did not answer within ${BOOT_TIMEOUT_MS / 1000}s`], []);
const results = await visitAll();
await sleep(500);
finish(smokeFailures(results, log), results);
