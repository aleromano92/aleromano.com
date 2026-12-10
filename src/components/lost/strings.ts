import type { SupportedLanguage } from '../../types/i18n';

export interface LostStrings {
  pageTitle: string;
  pageDescription: string;
  label: string;
  title: string;
  text: string;
  home: string;
  blog: string;
  lastSignal: string;
}

const strings: Record<SupportedLanguage, LostStrings> = {
  en: {
    pageTitle: 'Page Not Found',
    pageDescription: 'The page you are looking for does not exist.',
    label: 'Error 404 · signal lost',
    title: 'This page crossed the event horizon.',
    text: "Nothing comes back out of a black hole, not even light, so the page you asked for can't be found any more. Everything on this side is still safe.",
    home: 'Take me home',
    blog: 'Read the blog',
    lastSignal: 'Last signal from',
  },
  it: {
    pageTitle: 'Pagina Non Trovata',
    pageDescription: 'La pagina che stai cercando non esiste.',
    label: 'Errore 404 · segnale perso',
    title: "Questa pagina ha oltrepassato l'orizzonte degli eventi.",
    text: 'Da un buco nero non torna indietro niente, nemmeno la luce: la pagina che cercavi non si può più trovare. Da questa parte è ancora tutto al sicuro.',
    home: 'Portami alla home',
    blog: 'Leggi il blog',
    lastSignal: 'Ultimo segnale da',
  },
};

export function lostStrings(language: SupportedLanguage): LostStrings {
  return strings[language];
}
