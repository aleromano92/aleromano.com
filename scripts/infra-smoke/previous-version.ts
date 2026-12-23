import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  type AfterUpgrade,
  firstSampleValue,
  type Seed,
  seededData,
  seedIsComplete,
  SPAN_ACCEPTED,
  STACK_SERVICES,
  touchesTheStack,
} from './infra-smoke.ts';
import { capture, COMPOSE, loki, POLL_INTERVAL_MS, prometheus, pullImages, randomHex, run, SCRATCH, sendSpan, SMOKE_OVERRIDES, traceFound } from './stack.ts';

const PREVIOUS = process.env.INFRA_SMOKE_PREVIOUS ?? 'HEAD^1';
const SEED_TIMEOUT_MS = 150_000;
const FLUSH_WAIT_MS = 10_000;
const SCRAPED_SAMPLES = 'count(up)';
const LOG_LINES = 'sum(count_over_time({job=~".+"}[5m]))';
const TEMPO_FLUSH_URL = 'http://tempo:3200/shutdown';

function git(args: readonly string[]): { status: number; stdout: string } {
  const result = spawnSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return { status: result.status ?? 1, stdout: result.stdout ?? '' };
}

function checkOutPrevious(): string | undefined {
  const dir = mkdtempSync(path.join(tmpdir(), 'infra-smoke-previous-'));
  if (git(['worktree', 'add', '--detach', dir, PREVIOUS]).status !== 0) return undefined;
  cpSync(SCRATCH, path.join(dir, SCRATCH), { recursive: true });
  cpSync(SMOKE_OVERRIDES, path.join(dir, SMOKE_OVERRIDES));
  return dir;
}

async function gatherSeed(dir: string, ca: string): Promise<Seed> {
  const traceId = randomHex(16);
  const deadline = Date.now() + SEED_TIMEOUT_MS;
  let accepted = false;
  let seed: Seed = { from: PREVIOUS, at: 0, traceId: undefined, hadMetrics: false, hadLogs: false };
  while (!seedIsComplete(seed) && Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
    accepted = accepted || sendSpan(traceId, dir) === SPAN_ACCEPTED;
    seed = {
      from: PREVIOUS,
      at: Math.floor(Date.now() / 1000),
      traceId: accepted && (await traceFound(traceId, ca)) ? traceId : undefined,
      hadMetrics: firstSampleValue(await prometheus(SCRAPED_SAMPLES, ca)) >= 1,
      hadLogs: firstSampleValue(await loki(LOG_LINES, ca)) >= 1,
    };
  }
  return seed;
}

async function askTempoToPersistTraces(dir: string): Promise<void> {
  run([...COMPOSE, 'exec', '-T', 'nginx', 'curl', '-s', '-o', '/dev/null', '--max-time', '10', TEMPO_FLUSH_URL], dir);
  await sleep(FLUSH_WAIT_MS);
}

async function seedIn(dir: string, ca: string): Promise<Seed | undefined> {
  const services = capture([...COMPOSE, 'config', '--services'], dir)
    .split('\n')
    .filter((service) => STACK_SERVICES.includes(service));
  console.log(`Starting the stack as it was at ${PREVIOUS}, to store data before the upgrade...`);
  const started = (await pullImages(services, dir)) && run([...COMPOSE, 'up', '--detach', '--no-deps', ...services], dir) === 0;
  if (!started) {
    console.log(`The stack at ${PREVIOUS} did not start: the upgrade check is skipped.`);
    run([...COMPOSE, 'down', '--volumes', '--remove-orphans'], dir);
    return undefined;
  }
  const seed = await gatherSeed(dir, ca);
  await askTempoToPersistTraces(dir);
  run([...COMPOSE, 'down', '--remove-orphans'], dir);
  console.log(`Stored by the version at ${PREVIOUS}: ${seededData(seed).join(', ') || 'nothing'}. Now upgrading on the same volumes.`);
  return seed;
}

export async function seedPreviousVersion(ca: string): Promise<Seed | undefined> {
  const changed = git(['diff', '--name-only', PREVIOUS, 'HEAD']);
  if (changed.status !== 0) {
    console.log(`No commit at ${PREVIOUS}: the upgrade check is skipped.`);
    return undefined;
  }
  if (!touchesTheStack(changed.stdout.split('\n'))) {
    console.log(`The stack is unchanged since ${PREVIOUS}: there is no upgrade to check.`);
    return undefined;
  }
  const dir = checkOutPrevious();
  if (dir === undefined) {
    console.log(`Could not check out ${PREVIOUS}: the upgrade check is skipped.`);
    return undefined;
  }
  try {
    return await seedIn(dir, ca);
  } finally {
    git(['worktree', 'remove', '--force', dir]);
  }
}

export async function afterUpgrade(seed: Seed | undefined, ca: string): Promise<AfterUpgrade> {
  if (seed === undefined) return { seedTraceFound: false, metricsAtSeed: 0, logsAtSeed: 0 };
  return {
    seedTraceFound: seed.traceId !== undefined && (await traceFound(seed.traceId, ca)),
    metricsAtSeed: firstSampleValue(await prometheus(SCRAPED_SAMPLES, ca, seed.at)),
    logsAtSeed: firstSampleValue(await loki(LOG_LINES, ca, seed.at)),
  };
}
