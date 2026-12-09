import type { SupportedLanguage } from '../../types/i18n';

export interface NoticeStrings {
  title: string;
  closeLabel: string;
  paragraphs: string[];
}

const LINK = 'class="link ext" target="_blank" rel="noopener noreferrer"';

const STRINGS: Record<SupportedLanguage, NoticeStrings> = {
  en: {
    title: 'This is NOT a cookie banner',
    closeLabel: 'Close banner',
    paragraphs: [
      `Cookie banners are a perfect example of a <strong>bad implementation</strong> of a good-in-theory principle. They've created an anti-pattern in user behavior where people immediately click and dismiss banners without reading them, making the entire exercise <strong>pointless</strong>. Meanwhile, EU bureaucracy continues to hinder the investment power of EU companies with such <strong>misguided regulations</strong>.`,
      `My website now has <strong>self-hosted analytics</strong> (<a href="https://github.com/aleromano92/aleromano.com/commit/f923e0ee69b7daa2fef0c887f44c403e3702096a" ${LINK}>implementation commit</a>) that <strong>respects your privacy choices</strong> (<a href="https://github.com/aleromano92/aleromano.com/blob/f923e0ee69b7daa2fef0c887f44c403e3702096a/src/scripts/analytics.ts#L122" ${LINK}>see code</a>) and <strong>stores no cookies</strong>. It tracks basic page views and interactions without any cross-site tracking or targeting data. Records are <strong>automatically deleted after 730 days</strong> (2 years) in line with GDPR storage-limitation principles.`,
      `I support initiatives like <a href="https://eu-acc.com/" ${LINK}>eu/acc</a> and <a href="https://ave-europa.eu/" ${LINK}>AVE Europe</a> to spread awareness and <strong>drive positive change</strong>.`,
    ],
  },
  it: {
    title: 'Questo NON è un banner dei cookie',
    closeLabel: 'Chiudi banner',
    paragraphs: [
      `I banner dei cookie sono un perfetto esempio di <strong>cattiva implementazione</strong> di un principio buono in teoria. Hanno creato un anti-pattern nel comportamento degli utenti dove le persone cliccano immediatamente e chiudono i banner senza leggerli, rendendo l'intero esercizio <strong>inutile</strong>. Nel frattempo, la burocrazia UE continua a ostacolare il potere di investimento delle aziende europee con tali <strong>regolamentazioni sbagliate</strong>.`,
      `Il mio sito web ora ha <strong>analytics self-hosted</strong> (<a href="https://github.com/aleromano92/aleromano.com/commit/f923e0ee69b7daa2fef0c887f44c403e3702096a" ${LINK}>commit implementazione</a>) che <strong>rispettano le tue scelte di privacy</strong> (<a href="https://github.com/aleromano92/aleromano.com/blob/f923e0ee69b7daa2fef0c887f44c403e3702096a/src/scripts/analytics.ts#L122" ${LINK}>vedi codice</a>) e <strong>non memorizzano cookie</strong>. Traccia visualizzazioni di pagina e interazioni base senza alcun tracciamento cross-site o dati di targeting. I dati vengono <strong>cancellati automaticamente dopo 730 giorni</strong> (2 anni) in linea con il principio di limitazione della conservazione del GDPR.`,
      `Supporto iniziative come <a href="https://eu-acc.com/" ${LINK}>eu/acc</a> e <a href="https://ave-europa.eu/" ${LINK}>AVE Europe</a> per diffondere consapevolezza e <strong>promuovere cambiamenti positivi</strong>.`,
    ],
  },
};

export function noticeStrings(language: SupportedLanguage): NoticeStrings {
  return STRINGS[language];
}
