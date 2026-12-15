import { describe, it, expect } from 'vitest';
import { finalPrBody, prTitle } from './pr-body.ts';

const run = { slug: '2026-w49', issue: 3, from: '2026-11-24', to: '2026-11-30', pubDate: '2026-12-01' };

describe('prTitle', () => {
  it('names the issue and its week', () => {
    expect(prTitle(run)).toBe('Weekly Picks #3 (2026-11-24 → 2026-11-30)');
  });
});

describe('finalPrBody', () => {
  it('appends the review checklist and the run facts to the digest', () => {
    const body = finalPrBody({ digest: '## Da leggere\n\nStuff\n', run, failedSources: [], candidateCount: 42 });
    expect(body.startsWith('## Da leggere\n\nStuff')).toBe(true);
    expect(body).toContain('- [ ] Ho letto per intero ogni articolo rimasto nel file');
    expect(body).toContain('**Merge** = pubblicato');
    expect(body).toContain('42 candidati');
    expect(body).not.toContain('Fonti non raggiunte');
  });

  it("asks for the edits in this week's issue file, never in the draft copy the next run learns from", () => {
    const body = finalPrBody({ digest: 'Digest', run, failedSources: [], candidateCount: 1 });
    expect(body).toContain(
      '- [ ] Ho modificato `src/content/picks/2026-w49.yaml` (non la bozza in `.claude/skills/weekly-picks/drafts/2026-w49.yaml`)',
    );
  });

  it('asks for keep, why and his Italian comment on every pick, never for his "voice"', () => {
    const body = finalPrBody({ digest: 'Digest', run, failedSources: [], candidateCount: 1 });
    expect(body).toContain('`keep: false`');
    expect(body).toContain('`why`');
    expect(body).toContain('il mio commento in italiano, in `commentIt`');
    expect(body).not.toContain('voce');
  });

  it('puts unreachable sources in plain sight', () => {
    const body = finalPrBody({
      digest: 'Digest',
      run,
      failedSources: [{ source: 'LeadDev', error: 'HTTP 503' }],
      candidateCount: 10,
    });
    expect(body).toContain('### ⚠️ Fonti non raggiunte');
    expect(body).toContain('- LeadDev: HTTP 503');
  });
});
