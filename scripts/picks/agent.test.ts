import { describe, it, expect } from 'vitest';
import { claudeArgs, FIX_PROMPT, polishArgs, SELECT_PROMPT, VALIDATION_ERRORS_PATH, validationErrorsReport } from './agent.ts';

function flagValues(args: string[], flag: string): string[] {
  const start = args.indexOf(flag) + 1;
  const end = args.findIndex((arg, i) => i >= start && arg.startsWith('--'));
  return args.slice(start, end === -1 ? undefined : end);
}

describe('claudeArgs', () => {
  it('runs the prompt non-interactively with only the file tools, never asking', () => {
    const args = claudeArgs('Do the thing.');
    expect(args.slice(0, 2)).toEqual(['--print', 'Do the thing.']);
    expect(flagValues(args, '--tools')).toEqual(['Read,Write,Edit']);
    expect(flagValues(args, '--permission-mode')).toEqual(['dontAsk']);
    expect(flagValues(args, '--setting-sources')).toEqual(['user']);
  });

  it('lets the agent read only the run, the skill and the published issues', () => {
    const reads = flagValues(claudeArgs(SELECT_PROMPT), '--allowedTools').filter((rule) => rule.startsWith('Read('));
    expect(reads).toEqual(['Read(.picks-run/**)', 'Read(.claude/skills/weekly-picks/**)', 'Read(src/content/picks/**)']);
  });

  it('lets the agent edit only the issue file and the digest', () => {
    const edits = flagValues(claudeArgs(SELECT_PROMPT), '--allowedTools').filter((rule) => !rule.startsWith('Read('));
    expect(edits).toEqual(['Edit(src/content/picks/*.yaml)', 'Edit(.picks-run/pr-body.md)']);
  });
});

describe('prompts', () => {
  it('points the first pass at the skill and the run index', () => {
    expect(SELECT_PROMPT).toContain('.claude/skills/weekly-picks/SKILL.md');
    expect(SELECT_PROMPT).toContain('.picks-run/index.md');
  });

  it('points the repair pass at the validator errors and the skill', () => {
    expect(FIX_PROMPT).toContain(VALIDATION_ERRORS_PATH);
    expect(FIX_PROMPT).toContain('.claude/skills/weekly-picks/SKILL.md');
  });

  it('keeps the validator errors where the agent may read them', () => {
    expect(VALIDATION_ERRORS_PATH).toBe('.picks-run/validation-errors.md');
  });
});

describe('validationErrorsReport', () => {
  const report = validationErrorsReport('src/content/picks/2026-w48.yaml', [
    'YAML: Nested mappings are not allowed in compact mappings at line 41, column 12:\n\n  - title: A: B\n           ^',
    'mustRead[0].url is not a collected candidate: https://example.com/x',
  ]);

  it('names the two files the agent may change', () => {
    expect(report).toContain('`src/content/picks/2026-w48.yaml`');
    expect(report).toContain('`.picks-run/pr-body.md`');
  });

  it('quotes every error verbatim, multi-line ones included', () => {
    expect(report).toContain('```text\nYAML: Nested mappings are not allowed in compact mappings at line 41, column 12:\n\n  - title: A: B\n           ^\n```');
    expect(report).toContain('```text\nmustRead[0].url is not a collected candidate: https://example.com/x\n```');
  });
});

describe('polishArgs', () => {
  it('points the agent at the polish guide and the one issue file', () => {
    const [, prompt] = polishArgs('2026-w49');
    expect(prompt).toContain('.claude/skills/weekly-picks/POLISH.md');
    expect(prompt).toContain('src/content/picks/2026-w49.yaml');
  });

  it('lets the agent read the skill and edit only that issue file and TASTE.md', () => {
    expect(flagValues(polishArgs('2026-w49'), '--allowedTools')).toEqual([
      'Read(.claude/skills/weekly-picks/**)',
      'Read(src/content/picks/2026-w49.yaml)',
      'Edit(src/content/picks/2026-w49.yaml)',
      'Edit(.claude/skills/weekly-picks/TASTE.md)',
    ]);
    expect(flagValues(polishArgs('2026-w49'), '--permission-mode')).toEqual(['dontAsk']);
  });

  it.each(['../secrets', '2026-w49/../../x', '*', ''])('refuses the slug %j', (slug) => {
    expect(() => polishArgs(slug)).toThrow(/not an issue slug/);
  });
});
