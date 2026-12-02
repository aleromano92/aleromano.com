import { describe, it, expect } from 'vitest';
import { checkPolish } from './polish-check.ts';

const issueYaml = ({ title = 'Calm', comment = 'I think its worth.', commentIt = 'Penso valga la pena.' } = {}) => `issue: 1
from: 2026-11-24
to: 2026-11-30
pubDate: 2026-12-01
mustRead:
  - title: "${title}"
    url: https://leaddev.com/calm
    source: "LeadDev"
    comment: >
      ${comment}
    commentIt: >
      ${commentIt}
`;

const before = issueYaml({ comment: 'I think its worth.', commentIt: 'Vecchia traduzione.' });

describe('checkPolish', () => {
  it('accepts edits to the English and Italian comments', () => {
    expect(checkPolish(before, issueYaml({ comment: "I think it's worth it.", commentIt: 'Penso ne valga la pena.' }))).toEqual([]);
  });

  it('accepts a file the polish left as it was', () => {
    expect(checkPolish(before, before)).toEqual([]);
  });

  it('rejects any change outside the comments', () => {
    expect(checkPolish(before, issueYaml({ title: 'Calmer' }))).toEqual([
      'the polish may change only comment and commentIt, and it changed something else',
    ]);
  });

  it('rejects a dropped pick', () => {
    const dropped = before.replace(/mustRead:[\s\S]*$/, 'niceToRead:\n  - title: "Calm"\n    url: https://leaddev.com/calm\n    source: "LeadDev"\n    comment: x\n    commentIt: x\n');
    expect(checkPolish(before, dropped)).toEqual(['the polish may change only comment and commentIt, and it changed something else']);
  });

  it('requires the Italian comment it was asked to write', () => {
    const englishOnly = issueYaml().replace(/\n {4}commentIt:[\s\S]*$/, '\n');
    expect(checkPolish(before, englishOnly)).toEqual(['mustRead.0: add commentIt, the Italian translation of comment']);
  });

  it('reports a file it broke', () => {
    expect(checkPolish(before, 'issue: [unclosed')[0]).toMatch(/^YAML: /);
  });
});
