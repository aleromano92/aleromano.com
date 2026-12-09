import type { SupportedLanguage } from '../../types/i18n';

export interface CvStrings {
  pageTitle: string;
  description: string;
  eyebrow: string;
  download: string;
  write: string;
  contactLabel: string;
}

const strings: Record<SupportedLanguage, CvStrings> = {
  en: {
    pageTitle: 'Curriculum vitae',
    description: 'Curriculum Vitae of Alessandro Romano',
    eyebrow: 'Curriculum vitae',
    download: 'Download PDF',
    write: 'Write me',
    contactLabel: 'Contacts',
  },
  it: {
    pageTitle: 'Curriculum vitae',
    description: 'Curriculum Vitae di Alessandro Romano',
    eyebrow: 'Curriculum vitae',
    download: 'Scarica il PDF',
    write: 'Scrivimi',
    contactLabel: 'Contatti',
  },
};

export function cvStrings(language: SupportedLanguage): CvStrings {
  return strings[language];
}
