import type { Issue } from '../../src/utils/picks/schema.ts';
import { missingItalianComments, parseDraft } from './draft-check.ts';

const COMMENT_FIELDS = new Set(['comment', 'commentIt']);

function withoutComments(issue: Issue): string {
  return JSON.stringify(issue, (key, value: unknown) => (COMMENT_FIELDS.has(key) ? undefined : value));
}

export function checkPolish(beforeYaml: string, afterYaml: string): string[] {
  const after = parseDraft(afterYaml);
  if (after.issue === null) return after.errors;
  const before = parseDraft(beforeYaml);
  const changedMore = before.issue === null || withoutComments(before.issue) !== withoutComments(after.issue);
  return [
    ...(changedMore ? ['the polish may change only comment and commentIt, and it changed something else'] : []),
    ...missingItalianComments(after.issue),
  ];
}
