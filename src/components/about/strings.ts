import type { SupportedLanguage } from '../../types/i18n';
import type { NowCategory, NowEntryStatus } from './now';

export interface AboutStrings {
  pageTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  landsatAlt: string;
  landsatCredit: string;
  landsatLink: string;
  enlarge: string;
  biographyTitle: string;
  experienceTitle: string;
  experienceIntro: string;
  currentPosition: string;
  viewCv: string;
  linkedIn: string;
  nowTitle: string;
  categories: Record<NowCategory, string>;
  statuses: Record<NowEntryStatus, string>;
  history: string;
  historyNote: string;
  xTitle: string;
  xBadge: string;
  xLead: string;
  xStory: string[];
  xFrozen: string;
  xPostLink: string;
  xPhoto: string;
  xCachingTitle: string;
  xCaching: string[];
  xReadMore: string;
  xReadMoreJoin: string;
  xPosts: { href: string; label: string }[];
  xTimeline: string;
  rss: string;
}

export const CACHE_SNIPPET = `// src/utils/twitter/twitter.ts — serve fresh, fall back to stale
private async fetchRawData(): Promise<TwitterRawDataResponse> {
  const cached = this.cache.get(TWITTER_CACHE_KEY);
  if (cached) {
    return { apiResponse: JSON.parse(cached), freshness: DataFreshness.CACHE };
  }

  try {
    const apiResponse = await this.fetchFromApi();
    this.cache.set(TWITTER_CACHE_KEY, JSON.stringify(apiResponse), CACHE_TTL);
    return { apiResponse, freshness: DataFreshness.LIVE };
  } catch (error) {
    // 402 Payment Required is exactly what pay-per-use now throws.
    const stale = this.cache.getStale(TWITTER_CACHE_KEY);
    if (stale) {
      return { apiResponse: JSON.parse(stale), freshness: DataFreshness.CACHE };
    }
    throw error; // nothing cached: let the UI show its error state
  }
}`;

const strings: Record<SupportedLanguage, AboutStrings> = {
  en: {
    pageTitle: 'About',
    eyebrow: 'About',
    title: 'My story',
    description: 'Senior Engineering Manager at Mollie, father of two amazing kids, and funny lovely husband. Addicted to details and obsessed with how things work: from Cloud services to human relationships.',
    landsatAlt: 'The name "Alessandro" spelled out using NASA Landsat satellite imagery',
    landsatCredit: 'Want a similar image? Generate yours at NASA’s',
    landsatLink: 'Your Name in Landsat',
    enlarge: 'Enlarge',
    biographyTitle: 'Biography',
    experienceTitle: 'Work experience',
    experienceIntro: 'The most relevant roles. The full list is in my CV.',
    currentPosition: 'Current Position',
    viewCv: 'View full CV',
    linkedIn: 'See more on LinkedIn',
    nowTitle: "What I'm up to now",
    categories: {
      learning: '📚 Learning',
      reading: '📖 Reading',
      sideProjects: '💻 Side Projects',
      personal: '🏠 Personal',
    },
    statuses: { completed: '✓ Completed', ongoing: '→ Ongoing', dropped: '✗ Dropped' },
    history: 'What I Did Before',
    historyNote: "Status reflects the state when the next NOW section was written. I won't retroactively update past entries.",
    xTitle: 'Latest from X',
    xBadge: '⚰️ Deprecated',
    xLead: 'This used to be a live feed from X.',
    xStory: [
      'For a while this section fetched my six most recent posts straight from X, server-side, on every page render — throttled by a cache so I never hammered the API.',
      'In February 2026 X <a href="https://devcommunity.x.com/t/announcing-the-launch-of-x-api-pay-per-use-pricing/256476" target="_blank" rel="noopener noreferrer">retired its free API tier in favour of pay-per-use pricing</a>. Keeping a hobby feed alive stopped making sense, so I froze it. The tweets below are the last six the live integration ever pulled — they will never update again.',
    ],
    xFrozen: 'Frozen snapshot — hover a card to bring it back to life.',
    xPostLink: 'Open this post on X',
    xPhoto: 'Photo attached to the post',
    xCachingTitle: 'How it worked: caching X in SQLite',
    xCaching: [
      'Even while it was live, I never called X on every page load — that would have burned through the rate limits in minutes. Every response was cached in <strong>SQLite</strong> (via <code>better-sqlite3</code>, behind a small connection pool) with a <strong>72-hour TTL</strong>.',
      'The part I liked most was the fallback: if a fetch failed — including the <code>402 Payment Required</code> that pay-per-use now returns — the service served the last known-good copy, even if stale, so the page never broke. Ironically, that same fallback is what let the section degrade gracefully the day the API died.',
    ],
    xReadMore: 'I wrote more about building and hardening this in',
    xReadMoreJoin: ' and ',
    xPosts: [
      { href: '/posts/manage-parent-code-ai', label: 'I Manage, I Parent and I Code' },
      { href: '/posts/agent-ready-codebase', label: 'Making My Codebase Agent-Ready' },
    ],
    xTimeline: 'See my latest posts on X',
    rss: 'Subscribe to my RSS feed',
  },
  it: {
    pageTitle: 'Chi Sono',
    eyebrow: 'Chi sono',
    title: 'La mia storia',
    description: 'Senior Engineering Manager a Mollie, padre di due bambini fantastici e marito divertente e affettuoso. Ossessionato dai dettagli e da come funzionano le cose: dai servizi Cloud alle relazioni umane.',
    landsatAlt: 'Il nome "Alessandro" composto usando immagini satellitari Landsat della NASA',
    landsatCredit: 'Vuoi un’immagine simile? Generala su',
    landsatLink: 'Your Name in Landsat',
    enlarge: 'Ingrandisci',
    biographyTitle: 'Biografia',
    experienceTitle: 'Esperienze lavorative',
    experienceIntro: "I ruoli più rilevanti. L'elenco completo è nel mio CV.",
    currentPosition: 'Posizione Attuale',
    viewCv: 'Vedi CV completo',
    linkedIn: 'Vedi di più su LinkedIn',
    nowTitle: 'Cosa sto facendo ora',
    categories: {
      learning: '📚 Studio',
      reading: '📖 Letture',
      sideProjects: '💻 Progetti Personali',
      personal: '🏠 Vita Personale',
    },
    statuses: { completed: '✓ Completato', ongoing: '→ In corso', dropped: '✗ Abbandonato' },
    history: 'Cosa Facevo Prima',
    historyNote: 'Lo stato riflette la situazione al momento della scrittura della sezione NOW successiva. Non aggiornerò retroattivamente le voci passate.',
    xTitle: 'Ultimi post da X',
    xBadge: '⚰️ Deprecato',
    xLead: 'Qui c’era un feed live da X.',
    xStory: [
      'Per un po’ questa sezione recuperava i miei sei post più recenti direttamente da X, lato server, ad ogni render della pagina — con una cache a fare da freno per non martellare le API.',
      'A febbraio 2026 X <a href="https://devcommunity.x.com/t/announcing-the-launch-of-x-api-pay-per-use-pricing/256476" target="_blank" rel="noopener noreferrer">ha ritirato il piano gratuito delle API a favore di un modello pay-per-use</a>. Tenere in vita un feed per hobby ha smesso di avere senso, così l’ho congelato. I tweet qui sotto sono gli ultimi sei che l’integrazione live ha mai recuperato — non si aggiorneranno mai più.',
    ],
    xFrozen: 'Istantanea congelata — passa sopra una card per riportarla in vita.',
    xPostLink: 'Apri questo post su X',
    xPhoto: 'Foto allegata al post',
    xCachingTitle: 'Come funzionava: cache di X in SQLite',
    xCaching: [
      'Anche quando era live, non chiamavo X ad ogni caricamento — avrei esaurito i rate limit in pochi minuti. Ogni risposta veniva messa in cache in <strong>SQLite</strong> (tramite <code>better-sqlite3</code>, dietro un piccolo connection pool) con un <strong>TTL di 72 ore</strong>.',
      'La parte che preferivo era il fallback: se una fetch falliva — incluso il <code>402 Payment Required</code> che ora restituisce il pay-per-use — il servizio serviva l’ultima copia valida, anche se scaduta, così la pagina non si rompeva mai. Ironicamente, è proprio quel fallback ad aver fatto degradare la sezione con grazia il giorno in cui l’API è morta.',
    ],
    xReadMore: 'Ne ho scritto di più, tra costruzione e messa in sicurezza, in',
    xReadMoreJoin: ' e ',
    xPosts: [
      { href: '/it/posts/manage-parent-code-ai', label: 'Faccio il Manager, il Padre e lo Sviluppatore' },
      { href: '/it/posts/agent-ready-codebase', label: 'Rendere la mia Codebase Pronta per gli Agenti AI' },
    ],
    xTimeline: 'Vedi i miei ultimi post su X',
    rss: 'Iscriviti al mio feed RSS',
  },
};

export function aboutStrings(language: SupportedLanguage): AboutStrings {
  return strings[language];
}
