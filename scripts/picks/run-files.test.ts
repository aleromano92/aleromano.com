import { describe, it, expect } from 'vitest';
import { candidateFiles, renderCandidate, renderIndex, renderTasteHistory, wrapText } from './run-files.ts';
import type { Candidate } from './candidates.ts';
import type { TasteEntry } from './history.ts';

const candidate = (overrides: Partial<Candidate> = {}): Candidate => ({
  id: 'C01',
  url: 'https://leaddev.com/calm',
  title: 'Calm incident reviews',
  source: 'LeadDev',
  pool: 'subscription',
  publishedAt: '2026-11-25',
  summary: 'How to run them.',
  excerpt: 'Body text.',
  wordCount: 900,
  readingMinutes: 5,
  previewOnly: false,
  paywalled: false,
  alsoIn: [],
  ...overrides,
});

describe('wrapText', () => {
  it('wraps on word boundaries without losing words', () => {
    const text = 'one two three four five six seven eight nine ten';
    const wrapped = wrapText(text, 15);
    expect(wrapped.split('\n').every((line) => line.length <= 15)).toBe(true);
    expect(wrapped.replace(/\n/g, ' ')).toBe(text);
  });

  it('keeps a single overlong word on its own line', () => {
    expect(wrapText('a supercalifragilistic b', 5)).toBe('a\nsupercalifragilistic\nb');
  });
});

describe('renderCandidate', () => {
  it('shows everything the selection needs', () => {
    const markdown = renderCandidate(
      candidate({
        via: 'Software Lead Weekly',
        alsoIn: ['Hacker News'],
        hackerNews: { points: 812, discussionUrl: 'https://news.ycombinator.com/item?id=9' },
      }),
    );
    expect(markdown).toContain('## C01 — Calm incident reviews');
    expect(markdown).toContain('- URL: https://leaddev.com/calm');
    expect(markdown).toContain('- Source: LeadDev · pool: subscription · via: Software Lead Weekly · also in: Hacker News');
    expect(markdown).toContain('- Published: 2026-11-25 · Reading time: 5 min · Text: full · Paywalled: no');
    expect(markdown).toContain('- Hacker News: 812 points, discussion https://news.ycombinator.com/item?id=9');
    expect(markdown).toContain('- Summary: How to run them.');
    expect(markdown).toContain('Body text.');
  });

  it('is explicit about previews, paywalls and unknowns', () => {
    const markdown = renderCandidate(
      candidate({ previewOnly: true, paywalled: true, readingMinutes: null, publishedAt: null, summary: '', excerpt: '' }),
    );
    expect(markdown).toContain('- Published: unknown · Reading time: unknown · Text: preview only · Paywalled: yes');
    expect(markdown).toContain('- Summary: (none)');
    expect(markdown).toContain('(no text could be extracted)');
  });
});

describe('candidateFiles', () => {
  it('splits candidates into numbered files of a bounded size', () => {
    const candidates = Array.from({ length: 23 }, (_, i) => candidate({ id: `C${String(i + 1).padStart(2, '0')}` }));
    const files = candidateFiles(candidates, 10);
    expect(files.map((f) => f.name)).toEqual(['candidates-01.md', 'candidates-02.md', 'candidates-03.md']);
    expect(files[0].content).toContain('## C10 —');
    expect(files[0].content).not.toContain('## C11 —');
    expect(files[2].content).toContain('## C23 —');
  });

  it('produces no file when there is nothing to read', () => {
    expect(candidateFiles([], 10)).toEqual([]);
  });
});

describe('renderIndex', () => {
  it('lists the run, the files to read, source counts, failures and bonus wins', () => {
    const markdown = renderIndex({
      run: { slug: '2026-w49', issue: 3, from: '2026-11-24', to: '2026-11-30', pubDate: '2026-12-01' },
      candidateFileNames: ['candidates-01.md', 'candidates-02.md'],
      sourceCounts: [
        { source: 'LeadDev', pool: 'subscription', candidates: 7 },
        { source: 'Anthropic', pool: 'bonus', candidates: 0 },
      ],
      failedSources: [{ source: 'Charity Majors', error: 'HTTP 503' }],
      bonusWins: [{ source: 'Anthropic', wins: 3 }],
    });
    expect(markdown).toContain('issue #3 (`2026-w49`)');
    expect(markdown).toContain('2026-11-24 → 2026-11-30');
    expect(markdown).toContain('.picks-run/candidates-02.md');
    expect(markdown).toContain('- LeadDev (subscription): 7');
    expect(markdown).toContain('- Charity Majors: HTTP 503');
    expect(markdown).toContain('- Anthropic: 3');
  });

  it('says so when nothing failed and no bonus was ever published', () => {
    const markdown = renderIndex({
      run: { slug: '2026-w49', issue: 1, from: '2026-11-24', to: '2026-11-30', pubDate: '2026-12-01' },
      candidateFileNames: [],
      sourceCounts: [],
      failedSources: [],
      bonusWins: [],
    });
    expect(markdown).toContain('Every source answered.');
    expect(markdown).toContain('No bonus published yet.');
  });
});

describe('renderTasteHistory', () => {
  it('explains the first run has no history', () => {
    expect(renderTasteHistory([])).toContain('No published issue yet');
  });

  it('shows kept, moved, rewritten, dropped and added picks', () => {
    const entry: TasteEntry = {
      slug: '2026-w48',
      kept: [
        {
          pick: { title: 'Kept', url: 'https://a.com/k', source: 'LeadDev', keep: true, why: 'Il tema del mio blog', comment: 'Final words' },
          draftTier: 'mustRead',
          finalTier: 'niceToRead',
          draftComment: 'Draft words',
        },
      ],
      dropped: [{ pick: { title: 'Gone', url: 'https://a.com/g', source: 'LeadDev', keep: false, why: 'Troppo basic', comment: 'x' }, tier: 'mustRead' }],
      added: [{ pick: { title: 'Mine', url: 'https://a.com/m', source: 'Blog', keep: true, comment: 'Found it myself' }, tier: 'bonus' }],
    };
    const markdown = renderTasteHistory([entry]);
    expect(markdown).toContain('## 2026-w48');
    expect(markdown).toContain('Kept (LeadDev) — mustRead → niceToRead');
    expect(markdown).toContain('Kept (LeadDev) — mustRead → niceToRead\n  - why: Il tema del mio blog\n  - draft comment: Draft words\n  - his comment: Final words');
    expect(markdown).toContain('Gone (LeadDev) — was mustRead\n  - why: Troppo basic\n');
    expect(markdown).not.toContain('his comment: x');
    expect(markdown).toContain('Mine (Blog) — bonus\n  - his comment: Found it myself');
  });
});
