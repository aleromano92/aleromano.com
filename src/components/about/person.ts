import type { SupportedLanguage } from '../../types/i18n';

const SITE = 'https://aleromano.com';

const LOCALIZED = {
  en: {
    url: SITE,
    knowsAbout: ['Software Engineering', 'Engineering Management', 'Cloud Architecture', 'Team Leadership'],
    region: 'Lombardy',
    italian: 'Italian',
    english: 'English',
  },
  it: {
    url: `${SITE}/it`,
    knowsAbout: ['Ingegneria del Software', 'Gestione Engineering', 'Architettura Cloud', 'Leadership di Team'],
    region: 'Lombardia',
    italian: 'Italiano',
    english: 'Inglese',
  },
} satisfies Record<SupportedLanguage, unknown>;

export function personStructuredData(language: SupportedLanguage, description: string, imagePath: string) {
  const local = LOCALIZED[language];
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Alessandro Romano',
    alternateName: 'Ale Romano',
    description,
    url: local.url,
    image: new URL(imagePath, SITE).href,
    sameAs: [
      'https://twitter.com/_aleromano',
      'https://github.com/aleromano92',
      'https://linkedin.com/in/alessandroromano92',
      SITE,
    ],
    jobTitle: 'Senior Engineering Manager',
    worksFor: { '@type': 'Organization', name: 'Mollie', url: 'https://mollie.com' },
    knowsAbout: [...local.knowsAbout, 'TypeScript', 'JavaScript', 'Azure', 'System Design'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Busto Arsizio',
      addressRegion: local.region,
      addressCountry: 'IT',
    },
    nationality: 'Italian',
    speaks: [
      { '@type': 'Language', name: local.italian, alternateName: 'it' },
      { '@type': 'Language', name: local.english, alternateName: 'en' },
    ],
  };
}
