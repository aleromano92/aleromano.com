import type { SupportedLanguage } from '../../types/i18n';

export interface ChromeStrings {
  skip: string;
  homeLabel: string;
  mainNavigation: string;
  navigation: { home: string; about: string; blog: string; picks: string; contact: string };
  languageGroup: string;
  menu: string;
  close: string;
  pauseAnimations: string;
  switchTheme: string;
  workWithMe: string;
  callToAction: string;
  letsTalk: string;
  licensedUnder: string;
  cookiePolicy: string;
  eventHorizon: string;
  elsewhere: string;
  rss: string;
}

const STRINGS: Record<SupportedLanguage, ChromeStrings> = {
  en: {
    skip: 'Skip to content',
    homeLabel: 'Alessandro Romano, home',
    mainNavigation: 'Main',
    navigation: { home: 'Home', about: 'About', blog: 'Blog', picks: 'Picks', contact: 'Contact' },
    languageGroup: 'Language',
    menu: 'Menu',
    close: 'Close',
    pauseAnimations: 'Pause animations',
    switchTheme: 'Switch between light and dark theme',
    workWithMe: 'Work with me',
    callToAction:
      'Need help launching your startup, scaling your engineering team, or growing as a software engineer?',
    letsTalk: "Let's talk",
    licensedUnder: 'Content licensed under',
    cookiePolicy: '(Not a) Cookie Policy',
    eventHorizon: 'Do not cross the event horizon',
    elsewhere: 'Elsewhere',
    rss: 'RSS feed',
  },
  it: {
    skip: 'Vai al contenuto',
    homeLabel: 'Alessandro Romano, home',
    mainNavigation: 'Principale',
    navigation: { home: 'Home', about: 'Chi sono', blog: 'Blog', picks: 'Picks', contact: 'Contatti' },
    languageGroup: 'Lingua',
    menu: 'Menu',
    close: 'Chiudi',
    pauseAnimations: 'Metti in pausa le animazioni',
    switchTheme: 'Passa dal tema chiaro a quello scuro',
    workWithMe: 'Lavora con me',
    callToAction:
      'Hai bisogno di aiuto per lanciare la tua startup, scalare il tuo team di ingegneria, o crescere come ingegnere software?',
    letsTalk: 'Parliamone',
    licensedUnder: 'Contenuti con licenza',
    cookiePolicy: '(Non è una) Cookie Policy',
    eventHorizon: "Non oltrepassare l'orizzonte degli eventi",
    elsewhere: 'Altrove',
    rss: 'Feed RSS',
  },
};

export function chromeStrings(language: SupportedLanguage): ChromeStrings {
  return STRINGS[language];
}
