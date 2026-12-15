import { commentLinks, linkTarget } from '../../src/utils/picks/comment-links.ts';
import type { Issue } from '../../src/utils/picks/schema.ts';
import { bothComments, parseDraft, picksWithInstructions, placedPicks } from './draft-check.ts';

const COMMENT_FIELDS = new Set(['comment', 'commentIt']);

function withoutComments(issue: Issue): string {
  return JSON.stringify(issue, (key, value: unknown) => (COMMENT_FIELDS.has(key) ? undefined : value));
}

export function reviewedFileErrors(yaml: string): string[] {
  return parseDraft(yaml).errors.map((error) => `your issue file does not load, fix it and push again: ${error}`);
}

function linkErrors(before: Issue, after: Issue): string[] {
  const written = placedPicks(before).map(({ pick }) => bothComments(pick));
  return placedPicks(after).flatMap(({ pick, where }, index) => {
    const linked = commentLinks(pick.comment ?? '');
    const invented = linked
      .filter((url) => !written[index].includes(url))
      .map((url) => `${where}: the polish linked ${url}, which Alessandro did not write`);
    const translated = commentLinks(pick.commentIt ?? '').map(linkTarget).join(' ');
    const mismatch = translated === linked.map(linkTarget).join(' ') ? [] : [`${where}: commentIt must link to what comment links to`];
    return [...invented, ...mismatch];
  });
}

function unpairedComments(issue: Issue): string[] {
  return placedPicks(issue)
    .filter(({ pick }) => pick.keep && (pick.comment === undefined) !== (pick.commentIt === undefined))
    .map(({ where }) => `${where}: a kept pick needs both comment and commentIt, or neither`);
}

export function checkPolish(beforeYaml: string, afterYaml: string): string[] {
  const before = parseDraft(beforeYaml);
  if (before.issue === null) return reviewedFileErrors(beforeYaml);
  const after = parseDraft(afterYaml);
  if (after.issue === null) return after.errors;
  if (withoutComments(before.issue) !== withoutComments(after.issue)) {
    return ['the polish may change only comment and commentIt, and it changed something else'];
  }
  const leftover = picksWithInstructions(after.issue).map((where) => `${where}: carry out the CLAUDE instruction and delete it`);
  return [...leftover, ...linkErrors(before.issue, after.issue), ...unpairedComments(after.issue)];
}
