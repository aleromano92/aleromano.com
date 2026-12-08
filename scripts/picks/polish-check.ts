import { commentLinks, linkTarget } from '../../src/utils/picks/comment-links.ts';
import type { Issue } from '../../src/utils/picks/schema.ts';
import { bothComments, missingItalianComments, parseDraft, picksWithInstructions, placedPicks } from './draft-check.ts';

const COMMENT_FIELDS = new Set(['comment', 'commentIt']);

function withoutComments(issue: Issue): string {
  return JSON.stringify(issue, (key, value: unknown) => (COMMENT_FIELDS.has(key) ? undefined : value));
}

function linkErrors(before: Issue, after: Issue): string[] {
  const written = placedPicks(before).map(({ pick }) => bothComments(pick));
  return placedPicks(after).flatMap(({ pick, where }, index) => {
    const linked = commentLinks(pick.comment);
    const invented = linked
      .filter((url) => !written[index].includes(url))
      .map((url) => `${where}: the polish linked ${url}, which Alessandro did not write`);
    const translated = commentLinks(pick.commentIt ?? '').map(linkTarget).join(' ');
    const mismatch = translated === linked.map(linkTarget).join(' ') ? [] : [`${where}: commentIt must link to what comment links to`];
    return [...invented, ...mismatch];
  });
}

export function checkPolish(beforeYaml: string, afterYaml: string): string[] {
  const after = parseDraft(afterYaml);
  if (after.issue === null) return after.errors;
  const before = parseDraft(beforeYaml);
  if (before.issue === null || withoutComments(before.issue) !== withoutComments(after.issue)) {
    return ['the polish may change only comment and commentIt, and it changed something else', ...missingItalianComments(after.issue)];
  }
  const leftover = picksWithInstructions(after.issue).map((where) => `${where}: carry out the CLAUDE instruction and delete it`);
  return [...leftover, ...linkErrors(before.issue, after.issue), ...missingItalianComments(after.issue)];
}
