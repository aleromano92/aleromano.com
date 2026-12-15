import { DRAFTS_DIR, PUBLISHED_DIR } from './paths.ts';
import type { FailedSource, RunInfo } from './run-files.ts';

export interface PrBodyInput {
  digest: string;
  run: RunInfo;
  failedSources: readonly FailedSource[];
  candidateCount: number;
}

export function prTitle(run: RunInfo): string {
  return `Weekly Picks #${run.issue} (${run.from} → ${run.to})`;
}

function failedSourcesSection(failedSources: readonly FailedSource[]): string[] {
  if (failedSources.length === 0) return [];
  return [
    '### ⚠️ Fonti non raggiunte',
    '',
    'Questa settimana non ho potuto leggerle: i loro articoli mancano dai candidati.',
    '',
    ...failedSources.map((failure) => `- ${failure.source}: ${failure.error}`),
    '',
  ];
}

export function finalPrBody({ digest, run, failedSources, candidateCount }: PrBodyInput): string {
  return [
    digest.trim(),
    '',
    '---',
    '',
    ...failedSourcesSection(failedSources),
    '### Come si approva',
    '',
    '- [ ] Ho letto per intero ogni articolo rimasto nel file',
    `- [ ] Ho modificato \`${PUBLISHED_DIR}/${run.slug}.yaml\` (non la bozza in \`${DRAFTS_DIR}/${run.slug}.yaml\`)`,
    "- [ ] Su ogni articolo: `keep: false` se non ci metto la faccia, `why` per dire perché l'ho tenuto o scartato (non va sul sito, insegna a `TASTE.md`)",
    '- [ ] Su ogni articolo tenuto ho scritto il mio commento in italiano, in `commentIt`',
    '',
    "Quando fai push, un workflow traduce i tuoi commenti in inglese, corregge i refusi dell'italiano, esegue le tue istruzioni `CLAUDE …` e aggiorna `TASTE.md` con i tuoi `why`, in un commit a parte: rileggilo prima del merge. Finché un articolo tenuto non ha entrambi i commenti, la build resta rossa e la PR non si può mergiare.",
    '',
    `**Merge** = pubblicato su \`/picks/${run.slug}\`. **Chiudi** = scartato. Se resta aperta, la rassegna di martedì prossimo la chiude.`,
    '',
    `<sub>${candidateCount} candidati raccolti · settimana ${run.from} → ${run.to} · numero #${run.issue}</sub>`,
    '',
  ].join('\n');
}
