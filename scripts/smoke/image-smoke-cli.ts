import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { dockerfileNodeMajor, nodeVersionFailures, type RouteResult, smokeFailures, visitRoutes } from './smoke.ts';

const IMAGE = process.env.SMOKE_IMAGE ?? 'aleromano.com:smoke';
const CONTAINER = 'aleromano-image-smoke';
const PORT = process.env.SMOKE_PORT ?? '4398';
const BASE_URL = `http://127.0.0.1:${PORT}`;
const BOOT_TIMEOUT_MS = 30_000;

function docker(args: readonly string[]): { status: number; output: string } {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function startContainer(): boolean {
  docker(['rm', '--force', CONTAINER]);
  const environment = ['--env', 'NODE_ENV=production', '--env', 'ANALYTICS_SALT=image-smoke-salt', '--env', 'DATABASE_PATH=/app/data/main.db'];
  return docker(['run', '--detach', '--name', CONTAINER, '--publish', `127.0.0.1:${PORT}:4321`, ...environment, IMAGE]).status === 0;
}

function containerIsRunning(): boolean {
  return docker(['inspect', '--format', '{{.State.Running}}', CONTAINER]).output.trim() === 'true';
}

async function get(route: string): Promise<{ status: number; body: string }> {
  const response = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' });
  return { status: response.status, body: await response.text() };
}

async function waitForBoot(): Promise<boolean> {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline && containerIsRunning()) {
    try {
      await get('/robots.txt');
      return true;
    } catch {
      await sleep(250);
    }
  }
  return false;
}

function finish(failures: readonly string[], results: readonly RouteResult[], nodeVersion: string): never {
  const log = docker(['logs', CONTAINER]).output;
  docker(['rm', '--force', CONTAINER]);
  if (failures.length > 0) {
    console.error(`Image smoke test failed:\n${failures.map((failure) => `  ${failure}`).join('\n')}\n\nContainer log:\n${log}`);
    process.exit(1);
  }
  console.log(`Image smoke test passed: ${IMAGE} runs Node ${nodeVersion}, ${results.map((result) => result.path).join(' ')} → 200, container log clean.`);
  process.exit(0);
}

if (!startContainer()) finish([`docker could not start ${IMAGE}`], [], 'unknown');
if (!(await waitForBoot())) finish([`the container did not answer within ${BOOT_TIMEOUT_MS / 1000}s`], [], 'unknown');
const results = await visitRoutes(get);
await sleep(500);
const nodeVersion = docker(['exec', CONTAINER, 'node', '--version']).output.trim();
const expectedMajor = dockerfileNodeMajor(readFileSync('Dockerfile', 'utf8'));
finish([...smokeFailures(results, docker(['logs', CONTAINER]).output), ...nodeVersionFailures(expectedMajor, nodeVersion)], results, nodeVersion);
