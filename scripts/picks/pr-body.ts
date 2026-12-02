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
    `- [ ] Ho modificato \`${PUBLISHED_DIR}/${run.slug}.yaml\` (non la bozza in \`${DRAFTS_DIR}/${run.slug}.yaml\`), oppure lo accetto così com'è`,
    '- [ ] I commenti sono nel mio stile: li ho riscritti, o li accetto così',
    '- [ ] Ho tolto tutto quello su cui non metterei la faccia',
    '',
    "Quando fai push delle tue modifiche, un workflow corregge l'inglese dei commenti e riscrive l'italiano in un commit a parte, *Polish the English…*: rileggilo prima del merge.",
    '',
    `**Merge** = pubblicato su \`/picks/${run.slug}\`. **Chiudi** = scartato. Se resta aperta, la rassegna di martedì prossimo la chiude.`,
    '',
    `<sub>${candidateCount} candidati raccolti · settimana ${run.from} → ${run.to} · numero #${run.issue}</sub>`,
    '',
  ].join('\n');
}
