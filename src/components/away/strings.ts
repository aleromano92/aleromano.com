import type { SupportedLanguage } from '../../types/i18n';

export interface AwayStrings {
  pageTitle: string;
  label: string;
  title: string;
  text: string;
  waiting: string;
  listening: string;
  now: string;
}

const strings: Record<SupportedLanguage, AwayStrings> = {
  en: {
    pageTitle: 'Back in a moment',
    label: 'Status 503 · signal delayed',
    title: 'The site is on the far side of its orbit.',
    text: 'It will swing back into view in a moment. Usually this is a new version landing, and it takes a few seconds. Stay here: this page keeps listening and brings you in as soon as there is signal.',
    waiting: 'Listening again in {s} s',
    listening: 'Listening…',
    now: 'Try now',
  },
  it: {
    pageTitle: 'Torna tra un attimo',
    label: 'Stato 503 · segnale in ritardo',
    title: "Il sito è dall'altra parte della sua orbita.",
    text: 'Tornerà visibile tra un attimo. Di solito è una nuova versione in arrivo, e servono pochi secondi. Resta qui: questa pagina rimane in ascolto e ti fa entrare appena torna il segnale.',
    waiting: 'Di nuovo in ascolto tra {s} s',
    listening: 'In ascolto…',
    now: 'Riprova ora',
  },
};

export function awayStrings(language: SupportedLanguage): AwayStrings {
  return strings[language];
}
