import type { SupportedLanguage } from '../../types/i18n';
import type { Tier } from './tiers';

export interface PicksTranslations {
  pageTitle: string;
  pageDescription: string;
  intro: string;
  tiers: Record<Tier, string>;
  paywalled: string;
  via: string;
  disclosure: string;
  previousIssues: string;
  noIssues: string;
  rss: string;
  allIssues: string;
  issueName: (issue: number) => string;
  issueCount: (count: number) => string;
}

export const picksTranslations: Record<SupportedLanguage, PicksTranslations> = {
  en: {
    pageTitle: 'Weekly Picks',
    pageDescription: 'The articles I think engineering leaders should read each week, picked from the newsletters I follow.',
    intro:
      'Every week I go through the tech newsletters I follow and keep only what I think engineering leaders should read. If it is here, I have read it.',
    tiers: { mustRead: 'Must read', niceToRead: 'Nice to read', bonus: 'Bonus' },
    paywalled: 'Paywalled',
    via: 'via',
    disclosure: 'AI does the first pass; I read every pick before it goes here.',
    previousIssues: 'Previous issues',
    noIssues: 'The first issue is on its way.',
    rss: 'Subscribe via RSS',
    allIssues: 'All issues',
    issueName: (issue) => `Issue #${issue}`,
    issueCount: (count) => `${count} ${count === 1 ? 'issue' : 'issues'} so far`,
  },
  it: {
    pageTitle: 'Weekly Picks',
    pageDescription:
      'Gli articoli che secondo me un engineering leader dovrebbe leggere ogni settimana, scelti dalle newsletter che seguo.',
    intro:
      "Ogni settimana passo in rassegna le newsletter tech che seguo e tengo solo quello che secondo me un engineering leader dovrebbe leggere. Se è qui, l'ho letto. Gli articoli sono in inglese, i miei commenti anche in italiano.",
    tiers: { mustRead: 'Da leggere assolutamente', niceToRead: 'Se hai tempo', bonus: 'Bonus' },
    paywalled: 'A pagamento',
    via: 'via',
    disclosure: "L'AI fa la prima scrematura; io leggo ogni articolo prima che finisca qui.",
    previousIssues: 'Numeri precedenti',
    noIssues: 'Il primo numero è in arrivo.',
    rss: 'Iscriviti via RSS',
    allIssues: 'Tutti i numeri',
    issueName: (issue) => `Numero #${issue}`,
    issueCount: (count) => `${count} ${count === 1 ? 'numero' : 'numeri'} finora`,
  },
};

export function getPicksTranslations(language: SupportedLanguage): PicksTranslations {
  return picksTranslations[language];
}
