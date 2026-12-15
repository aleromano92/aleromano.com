import { describe, it, expect } from 'vitest';
import { checkDraft } from './draft-check.ts';
import type { Candidate } from './candidates.ts';
import type { RunInfo } from './run-files.ts';

const run: RunInfo = { slug: '2026-w49', issue: 3, from: '2026-11-24', to: '2026-11-30', pubDate: '2026-12-01' };

const candidate = (id: string, url: string, pool: Candidate['pool'], extra: Partial<Candidate> = {}): Candidate => ({
  id,
  url,
  title: id,
  source: pool === 'bonus' ? 'Anthropic' : 'LeadDev',
  pool,
  publishedAt: '2026-11-25',
  summary: '',
  excerpt: '',
  wordCount: 900,
  readingMinutes: 5,
  previewOnly: false,
  paywalled: false,
  alsoIn: [],
  ...extra,
});

const candidates = [
  candidate('C01', 'https://leaddev.com/calm', 'subscription'),
  candidate('C02', 'https://newsletter.pragmaticengineer.com/p/deep', 'subscription'),
  candidate('C03', 'https://www.anthropic.com/news/x', 'bonus', {
    hackerNews: { points: 900, discussionUrl: 'https://news.ycombinator.com/item?id=7' },
  }),
];

const pickYaml = (url: string, title = 'A title') => `    - title: ${title}
      url: ${url}
      source: LeadDev`;

const draft = ({
  header = `issue: 3\nfrom: 2026-11-24\nto: 2026-11-30\npubDate: 2026-12-01`,
  mustRead = [pickYaml('https://leaddev.com/calm')],
  niceToRead = [pickYaml('https://newsletter.pragmaticengineer.com/p/deep')],
  bonus = `bonus:\n  title: Bonus\n  url: https://www.anthropic.com/news/x\n  source: Anthropic`,
} = {}) =>
  `${header}\nmustRead:\n${mustRead.join('\n').replace(/^ {2}/gm, '')}\nniceToRead:\n${niceToRead.join('\n').replace(/^ {2}/gm, '')}\n${bonus}\n`;

const prBody = 'Rassegna: [Calm](https://leaddev.com/calm) e [HN](https://news.ycombinator.com/item?id=7).';

const check = (overrides: Partial<Parameters<typeof checkDraft>[0]> = {}) =>
  checkDraft({ yamlText: draft(), prBody, run, candidates, ...overrides });

describe('checkDraft', () => {
  it('accepts a draft that only uses this week’s candidates in the right tiers', () => {
    const result = check();
    expect(result.errors).toEqual([]);
    expect(result.issue?.mustRead[0].url).toBe('https://leaddev.com/calm');
  });

  it('leaves the review fields empty, for Alessandro to fill', () => {
    const reviewed = draft({
      mustRead: [`${pickYaml('https://leaddev.com/calm')}\n      commentIt: Ne vale la pena.`],
      niceToRead: [`${pickYaml('https://newsletter.pragmaticengineer.com/p/deep')}\n      keep: false`],
      bonus: `bonus:\n  title: Bonus\n  url: https://www.anthropic.com/news/x\n  source: Anthropic\n  why: CLAUDE ADD A LINK`,
    });
    expect(check({ yamlText: reviewed }).errors).toEqual([
      'mustRead.0: leave keep, why, commentIt and comment to Alessandro',
      'niceToRead.0: leave keep, why, commentIt and comment to Alessandro',
      'bonus: leave keep, why, commentIt and comment to Alessandro',
    ]);
  });

  it('accepts the empty slots a draft leaves for him', () => {
    const slots = `${pickYaml('https://leaddev.com/calm')}\n      keep: true\n      why:\n      commentIt:`;
    expect(check({ yamlText: draft({ mustRead: [slots] }) }).errors).toEqual([]);
  });

  it('reports YAML syntax errors', () => {
    expect(check({ yamlText: 'issue: [unclosed' }).errors[0]).toMatch(/^YAML: /);
  });

  it('reports schema violations with their path', () => {
    const errors = check({ yamlText: draft({ mustRead: [pickYaml('javascript:alert(1)')] }) }).errors;
    expect(errors.some((error) => error.startsWith('mustRead.0.url:'))).toBe(true);
  });

  it('requires the issue number and dates of this run', () => {
    const errors = check({ yamlText: draft({ header: `issue: 9\nfrom: 2026-11-23\nto: 2026-11-30\npubDate: 2026-12-02` }) }).errors;
    expect(errors).toEqual([
      'issue must be 3, found 9',
      'from must be 2026-11-24, found 2026-11-23',
      'pubDate must be 2026-12-01, found 2026-12-02',
    ]);
  });

  it('rejects a link that is not one of this week’s candidates', () => {
    const errors = check({ yamlText: draft({ mustRead: [pickYaml('https://evil.example/phish')] }) }).errors;
    expect(errors).toEqual(['mustRead: https://evil.example/phish is not one of this week’s candidates']);
  });

  it('rejects a candidate link with tracking parameters added back', () => {
    const errors = check({ yamlText: draft({ mustRead: [pickYaml('https://leaddev.com/calm?utm_source=x')] }) }).errors;
    expect(errors).toEqual(['mustRead: use the candidate URL exactly, https://leaddev.com/calm']);
  });

  it('keeps the bonus for the bonus pool and the tiers for subscriptions', () => {
    const errors = check({
      yamlText: draft({
        mustRead: [pickYaml('https://www.anthropic.com/news/x')],
        bonus: `bonus:\n  title: B\n  url: https://leaddev.com/calm\n  source: LeadDev`,
      }),
    }).errors;
    expect(errors).toEqual([
      'mustRead: https://www.anthropic.com/news/x comes from the bonus pool, only the bonus may use it',
      'bonus: https://leaddev.com/calm comes from a subscription, the bonus must come from outside them',
    ]);
  });

  it('rejects the same link twice', () => {
    const errors = check({
      yamlText: draft({ mustRead: [pickYaml('https://leaddev.com/calm')], niceToRead: [pickYaml('https://leaddev.com/calm', 'Again')] }),
    }).errors;
    expect(errors).toEqual(['niceToRead: https://leaddev.com/calm is picked more than once']);
  });

  it('rejects links in the PR body that are neither candidates nor their discussions', () => {
    const errors = check({ prBody: `${prBody} Also see https://evil.example/x.` }).errors;
    expect(errors).toEqual(['PR body links to https://evil.example/x, which is not a candidate']);
  });

  it.each([
    ['an Anthropic token', 'sk-ant-oat01-abcdefghijklmnop'],
    ['a GitHub token', 'ghp_abcdefghijklmnopqrstuvwxyz0123'],
    ['a fine-grained GitHub token', 'github_pat_11ABCDEFG0123456789_abcdefghij'],
  ])('refuses to publish anything that looks like %s', (_, secret) => {
    expect(check({ prBody: `${prBody} ${secret}` }).errors).toContain('the PR body contains something that looks like a secret');
    const yamlText = draft().replace('A title', `A title ${secret}`);
    expect(check({ yamlText }).errors).toContain('the issue file contains something that looks like a secret');
  });

  it('requires a PR body', () => {
    expect(check({ prBody: '   ' }).errors).toEqual(['the PR body is empty']);
  });
});
