import { PUBLISHED_DIR, RUN_DIR, SKILL_DIR } from './paths.ts';

const SKILL_PATH = `${SKILL_DIR}/SKILL.md`;
const DIGEST_PATH = `${RUN_DIR}/pr-body.md`;
export const VALIDATION_ERRORS_PATH = `${RUN_DIR}/validation-errors.md`;

const SLUG_PATTERN = /^\d{4}-w\d{2}$/;

const DRAFT_TOOLS = [
  `Read(${RUN_DIR}/**)`,
  `Read(${SKILL_DIR}/**)`,
  `Read(${PUBLISHED_DIR}/**)`,
  `Edit(${PUBLISHED_DIR}/*.yaml)`,
  `Edit(${DIGEST_PATH})`,
];

export const SELECT_PROMPT = `Read ${SKILL_PATH} and follow it to draft the Weekly Picks issue described in ${RUN_DIR}/index.md.`;

export const FIX_PROMPT = `The validator rejected your Weekly Picks draft. Read ${VALIDATION_ERRORS_PATH} and fix the files it names, following ${SKILL_PATH}. Change only what the errors require.`;

export function claudeArgs(prompt: string, allowedTools: readonly string[] = DRAFT_TOOLS): string[] {
  return [
    '--print',
    prompt,
    '--setting-sources',
    'user',
    '--tools',
    'Read,Write,Edit',
    '--permission-mode',
    'dontAsk',
    '--allowedTools',
    ...allowedTools,
  ];
}

export const TASTE_PATH = `${SKILL_DIR}/TASTE.md`;

export function polishArgs(slug: string): string[] {
  if (!SLUG_PATTERN.test(slug)) throw new Error(`${JSON.stringify(slug)} is not an issue slug`);
  const issuePath = `${PUBLISHED_DIR}/${slug}.yaml`;
  const prompt = `Read ${SKILL_DIR}/POLISH.md and follow it for ${issuePath}.`;
  return claudeArgs(prompt, [`Read(${SKILL_DIR}/**)`, `Read(${issuePath})`, `Edit(${issuePath})`, `Edit(${TASTE_PATH})`]);
}

export function validationErrorsReport(issuePath: string, errors: readonly string[]): string {
  const quoted = errors.map((error) => ['```text', error, '```'].join('\n'));
  return [
    '# The validator rejected the draft',
    '',
    `Fix \`${issuePath}\` and \`${DIGEST_PATH}\` so these errors go away. Change nothing else.`,
    '',
    ...quoted.flatMap((block) => [block, '']),
  ].join('\n');
}
