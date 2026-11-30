import { spawnSync } from 'node:child_process';
import { claudeArgs, FIX_PROMPT, SELECT_PROMPT } from './agent.ts';

const PROMPTS: Record<string, string> = { select: SELECT_PROMPT, fix: FIX_PROMPT };

const prompt = PROMPTS[process.argv[2] ?? ''];
if (prompt === undefined) {
  console.error('Usage: node scripts/picks/agent-cli.ts select|fix');
  process.exit(2);
}

const { status, error } = spawnSync('claude', claudeArgs(prompt), { stdio: 'inherit' });
if (error) throw error;
process.exit(status ?? 1);
