import type { SupportedLanguage } from '../../types/i18n';
import type { ContactReason, SubmitMessages } from '../../scripts/contact-form';

export type HelperKey = ContactReason | 'none';

export interface ContactStrings {
  pageTitle: string;
  pageDescription: string;
  eyebrow: string;
  title: string;
  lede: string;
  reason: string;
  reasons: Record<ContactReason, string>;
  helpers: Record<Exclude<HelperKey, 'general'>, string>;
  blogPostTitle: string;
  name: string;
  email: string;
  message: string;
  submit: string;
  submitting: string;
  openGitHubIssue: string;
  alerts: SubmitMessages;
}

const LINKEDIN = 'https://www.linkedin.com/in/alessandroromano92';

function linkedIn(label: string): string {
  return `<a class="link ext" href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

export const REASON_ORDER: readonly ContactReason[] = [
  'consultancy',
  'mentoring',
  'job',
  'blogpost',
  'general',
  'problems',
];

export const ISSUE_TRACKER = 'https://github.com/aleromano92/aleromano.com/issues/new';

const strings: Record<SupportedLanguage, ContactStrings> = {
  en: {
    pageTitle: 'Contact',
    pageDescription:
      'Get in touch with Alessandro Romano for consultancy, mentoring, job opportunities, or general inquiries about software engineering and leadership.',
    eyebrow: 'Contact',
    title: "Let's talk.",
    lede: 'Need help launching your startup, scaling your engineering team, or growing as a software engineer? Pick a reason and write to me.',
    reason: 'Reason',
    reasons: {
      consultancy: 'Consultancy request',
      mentoring: 'Mentoring',
      job: 'Job opportunities',
      blogpost: 'Blog Post Feedback',
      general: 'General inquiry',
      problems: 'Problems on the website',
    },
    helpers: {
      none: 'Pick a reason first: the form unlocks once you do.',
      consultancy: `Before reaching out, please review my ${linkedIn('LinkedIn profile')}. Then tell me why you think I could help your company, with a link for more details.`,
      mentoring: "Tell me why you think I could be of help and I'll happily do my best.",
      job: `Before reaching out, please review my ${linkedIn('LinkedIn profile')}. Then tell me why I could be a good fit, with a link for more details.`,
      blogpost: 'Share your thoughts, feedback, or questions about this post — I appreciate constructive discussions!',
      problems: 'Found something broken? The fastest way to get it fixed is a GitHub issue.',
    },
    blogPostTitle: 'Blog Post Title',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    submit: 'Submit',
    submitting: 'Submitting...',
    openGitHubIssue: 'Open GitHub Issue',
    alerts: {
      success: 'Your message has been sent successfully!',
      error: 'An error occurred. Please try again.',
      networkError: 'An unexpected error occurred. Please check your connection and try again.',
      emailSyntax: "That email address doesn't look right. Please double-check it.",
      emailDomain: "That email's domain doesn't seem to receive mail. Is it spelled correctly?",
    },
  },
  it: {
    pageTitle: 'Contatti',
    pageDescription:
      'Contatta Alessandro Romano per consulenza, mentoring, opportunità di lavoro o domande generali su ingegneria del software e leadership.',
    eyebrow: 'Contatti',
    title: 'Parliamone.',
    lede: 'Hai bisogno di aiuto per lanciare la tua startup, scalare il tuo team di ingegneria, o crescere come ingegnere software? Scegli un motivo e scrivimi.',
    reason: 'Motivo',
    reasons: {
      consultancy: 'Richiesta di consulenza',
      mentoring: 'Mentoring',
      job: 'Opportunità di lavoro',
      blogpost: 'Feedback su articolo',
      general: 'Domanda generale',
      problems: 'Problemi sul sito web',
    },
    helpers: {
      none: 'Scegli prima un motivo: il modulo si sblocca subito dopo.',
      consultancy: `Prima di contattarmi, dai un'occhiata al mio ${linkedIn('profilo LinkedIn')}. Poi scrivimi perché pensi che potrei aiutare la tua azienda, con un link per approfondire.`,
      mentoring: "Scrivimi perché pensi che potrei esserti d'aiuto e farò del mio meglio.",
      job: `Prima di contattarmi, dai un'occhiata al mio ${linkedIn('profilo LinkedIn')}. Poi scrivimi perché sarei adatto alla tua azienda, con un link per approfondire.`,
      blogpost:
        'Condividi pensieri, feedback o domande su questo articolo — apprezzo confronti costruttivi e discussioni interessanti!',
      problems: 'Hai trovato qualcosa che non funziona? Il modo più rapido per farlo sistemare è una issue su GitHub.',
    },
    blogPostTitle: 'Titolo del Post',
    name: 'Nome',
    email: 'Email',
    message: 'Messaggio',
    submit: 'Invia',
    submitting: 'Invio in corso...',
    openGitHubIssue: 'Apri Issue su GitHub',
    alerts: {
      success: 'Il tuo messaggio è stato inviato con successo!',
      error: 'Si è verificato un errore. Riprova.',
      networkError: 'Si è verificato un errore imprevisto. Controlla la connessione e riprova.',
      emailSyntax: "Quell'indirizzo email non sembra corretto. Ricontrollalo.",
      emailDomain: "Il dominio di quell'email non sembra ricevere posta. È scritto correttamente?",
    },
  },
};

export function contactStrings(language: SupportedLanguage): ContactStrings {
  return strings[language];
}
