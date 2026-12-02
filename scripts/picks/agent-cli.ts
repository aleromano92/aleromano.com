import { spawnSync } from 'node:child_process';
import { claudeArgs, FIX_PROMPT, polishArgs, SELECT_PROMPT } from './agent.ts';

const COMMANDS: Record<string, (arg: string) => string[]> = {
  select: () => claudeArgs(SELECT_PROMPT),
  fix: () => claudeArgs(FIX_PROMPT),
  polish: (slug) => polishArgs(slug),
};

const [command = '', arg = ''] = process.argv.slice(2);
const argsFor = COMMANDS[command];
if (argsFor === undefined) {
  console.error('Usage: node scripts/picks/agent-cli.ts select|fix|polish <slug>');
  process.exit(2);
}

const { status, error } = spawnSync('claude', argsFor(arg), { stdio: 'inherit' });
if (error) throw error;
process.exit(status ?? 1);
