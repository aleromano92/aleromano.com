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

  it('turns the links Alessandro wrote into Markdown links, in both languages', () => {
    const written = issueYaml({ comment: 'I wrote (about it)[https://aleromano.com/posts/x] before.', commentIt: 'x' });
    const polished = issueYaml({
      comment: 'I wrote [about it](https://aleromano.com/posts/x) before.',
      commentIt: 'Ne ho [scritto](https://aleromano.com/it/posts/x) prima.',
    });
    expect(checkPolish(written, polished)).toEqual([]);
  });

  it('rejects a link Alessandro did not write', () => {
    const polished = issueYaml({ comment: 'I think [it](https://evil.example/x) is worth it.', commentIt: 'Penso [ne](https://evil.example/x) valga la pena.' });
    expect(checkPolish(before, polished)).toEqual(['mustRead.0: the polish linked https://evil.example/x, which Alessandro did not write']);
  });

  it('requires the Italian comment to link where the English one does', () => {
    const written = issueYaml({ comment: 'See [this](https://aleromano.com/posts/x).', commentIt: 'x' });
    const polished = issueYaml({ comment: 'See [this](https://aleromano.com/posts/x).', commentIt: 'Guarda questo.' });
    expect(checkPolish(written, polished)).toEqual(['mustRead.0: commentIt must link to what comment links to']);
  });

  it('accepts English rewritten from the Italian, with the instruction carried out', () => {
    const written = issueYaml({ comment: 'Old English.', commentIt: 'Ne vale [la pena](https://x.dev/a). CLAUDE TRANSLATE AGAIN IN ENGLISH' });
    const polished = issueYaml({ comment: 'It is [worth it](https://x.dev/a).', commentIt: 'Ne vale [la pena](https://x.dev/a).' });
    expect(checkPolish(written, polished)).toEqual([]);
  });

  it('rejects a CLAUDE instruction left in place', () => {
    const polished = issueYaml({ comment: 'Worth it. CLAUDE MAKE IT A LINK', commentIt: 'Ne vale la pena.' });
    expect(checkPolish(before, polished)).toEqual(['mustRead.0: carry out the CLAUDE instruction and delete it']);
  });

  it('reports a file it broke', () => {
    expect(checkPolish(before, 'issue: [unclosed')[0]).toMatch(/^YAML: /);
  });
});
