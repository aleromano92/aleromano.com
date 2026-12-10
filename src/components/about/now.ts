import type { SupportedLanguage } from '../../types/i18n';

export type NowCategory = 'learning' | 'reading' | 'sideProjects' | 'personal';
export type NowEntryStatus = 'completed' | 'ongoing' | 'dropped';

export interface NowHistoryEntry {
  text: string;
  status: NowEntryStatus;
  comment?: string;
}

export interface NowHistoryQuarter extends Record<NowCategory, NowHistoryEntry[]> {
  quarter: string;
}

export interface NowContent extends Record<NowCategory, string[]> {
  updated: string;
  history: NowHistoryQuarter[];
}

export interface NowCardEntry {
  text: string;
  status?: NowEntryStatus;
  comment?: string;
}

export interface NowCard {
  title: string;
  entries: NowCardEntry[];
}

const NOW_CATEGORIES: readonly NowCategory[] = ['learning', 'reading', 'sideProjects', 'personal'];

export function nowCards(
  lists: Record<NowCategory, readonly (string | NowHistoryEntry)[]>,
  titles: Record<NowCategory, string>,
): NowCard[] {
  return NOW_CATEGORIES.filter((category) => lists[category].length > 0).map((category) => ({
    title: titles[category],
    entries: lists[category].map((entry) => (typeof entry === 'string' ? { text: entry } : entry)),
  }));
}

const content: Record<SupportedLanguage, NowContent> = {
  en: {
    updated: 'Last updated: July 2026',
    learning: [
      'Started learning how to customize a model using the /teach skill by Matt Pocock',
    ],
    reading: [
      'One Piece - Eiichiro Oda',
      'Kingdom - Yasuhisa Hara',
      'The Mind-Gut Connection - Emeran Mayer',
    ],
    sideProjects: [],
    personal: [
      'Renovation of our new house - almost done, finalizing details and cleaning, expected move-in October',
    ],
    history: [
      {
        quarter: 'Q2 2026',
        learning: [
          {
            text: '<a href="https://www.deeplearning.ai/courses/ai-agentic-design-patterns-with-autogen/" target="_blank" rel="noopener noreferrer">Agentic AI</a> by Andrew Ng',
            status: 'completed',
            comment: 'A great course on properly putting an LLM in charge of decisions in production',
          },
          {
            text: 'Claude Code in action, as Mollie now offers Claude Code instead of just Copilot',
            status: 'dropped',
            comment: 'Learning on the field instead',
          },
        ],
        reading: [
          { text: 'One Piece - Eiichiro Oda', status: 'ongoing' },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing' },
          {
            text: 'Until the End of Time - Brian Greene',
            status: 'dropped',
            comment: "It's not very appealing compared to other Greene books",
          },
        ],
        sideProjects: [
          {
            text: 'Being more present on <a href="https://www.linkedin.com/in/alessandroromano92" target="_blank" rel="noopener noreferrer">LinkedIn</a>',
            status: 'dropped',
            comment: "I still don't like LinkedIn and I have other priorities",
          },
        ],
        personal: [
          {
            text: 'Renovation of our new house - started the main floor',
            status: 'ongoing',
            comment: 'Almost done, finalizing details and cleaning, expected move-in October',
          },
          {
            text: 'Calisthenics workout 2-3 times per week, increasing difficulty',
            status: 'dropped',
            comment: 'Too hot',
          },
          {
            text: 'Facing intestinal dysbiosis and following a specific diet following doctor suggestion',
            status: 'completed',
            comment: 'Lost 7kg, now stabilizing',
          },
          {
            text: 'Playing Octopath Traveler 0',
            status: 'dropped',
            comment: 'Good game, but I prefer to wait for Final Fantasy Resonance',
          },
          { text: 'Playing Super Mario Ace Tennis', status: 'completed' },
          { text: 'Enjoyed holidays in Abruzzo', status: 'completed' },
        ],
      },
      {
        quarter: 'Q1 2026',
        learning: [
          {
            text: '<a href="https://www.deeplearning.ai/courses/ai-agentic-design-patterns-with-autogen/" target="_blank" rel="noopener noreferrer">Agentic AI</a> by Andrew Ng',
            status: 'ongoing',
            comment: 'Last chapter missing, lot of value and already applied to some Agent in production at Mollie',
          },
        ],
        reading: [
          {
            text: 'One Piece - Eiichiro Oda',
            status: 'ongoing',
            comment: 'Close to volume 105, Sanji unlocked Ifrit Jamble',
          },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing', comment: 'Volume 18' },
          {
            text: 'The Boys - Garth Ennis',
            status: 'completed',
            comment: 'Great story that keeps punching you in the belly until the end, curious to watch the series finale too',
          },
          { text: 'Until the End of Time - Brian Greene', status: 'ongoing', comment: 'Not liking the writing' },
          {
            text: "The Software Engineer's Guidebook - Gergely Orosz",
            status: 'dropped',
            comment: "I'll pick it another moment of my life",
          },
          {
            text: 'Understanding Distributed Systems - Roberto Vitillo',
            status: 'dropped',
            comment: "I'll pick it another moment",
          },
        ],
        sideProjects: [
          {
            text: 'Being more present on <a href="https://www.linkedin.com/in/alessandroromano92" target="_blank" rel="noopener noreferrer">LinkedIn</a>',
            status: 'ongoing',
            comment: "I still don't like this social network, but my followers are increasing",
          },
        ],
        personal: [
          {
            text: 'Renovation of our new house - currently working on the basement level',
            status: 'ongoing',
            comment: 'Basement level completed, started main floor',
          },
          {
            text: 'Light calisthenics workout every morning',
            status: 'ongoing',
            comment: 'Not every morning, 2-3 times per week, increasing difficulty',
          },
        ],
      },
      {
        quarter: 'Q4 2025',
        learning: [
          { text: 'Experimenting with AI Agents to automate "boring" processes', status: 'ongoing' },
          {
            text: 'Following the 30 days of AI project',
            status: 'dropped',
            comment: 'Required more than 30 minutes per day',
          },
        ],
        reading: [
          { text: 'The Secret of Secrets - Dan Brown', status: 'completed', comment: 'Not the best Dan Brown book' },
          {
            text: 'Thinking Fast and Slow - Daniel Kahneman',
            status: 'dropped',
            comment: 'Felt repetitive, found more interesting books',
          },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing' },
          { text: 'One Piece - Eiichiro Oda', status: 'ongoing' },
        ],
        sideProjects: [
          {
            text: 'Preparing the talk "3 Career Tips Nobody Talks About" for DevFest and Codemotion Milan',
            status: 'completed',
            comment: 'Got a 4.8/5 rating at Codemotion!',
          },
          { text: 'Working on the TODOs of this website', status: 'ongoing' },
        ],
        personal: [
          { text: 'Spending quality time with my two kids, discovering new playgrounds', status: 'ongoing' },
          {
            text: 'Planning renovation work for our new house',
            status: 'completed',
            comment: 'Started the real work!',
          },
          { text: 'Getting back to running at 5:30min/km pace', status: 'ongoing' },
          {
            text: 'Played Final Fantasy VI Pixel Remaster',
            status: 'completed',
            comment: 'An interactive Opera, loved it!',
          },
          {
            text: 'Played Resident Evil 4 Remake',
            status: 'completed',
            comment: 'Liked some gameplay improvements, but I prefer the original',
          },
        ],
      },
    ],
  },
  it: {
    updated: 'Ultimo aggiornamento: Luglio 2026',
    learning: [
      'Iniziato a imparare come personalizzare un modello usando la skill /teach di Matt Pocock',
    ],
    reading: [
      'One Piece - Eiichiro Oda',
      'Kingdom - Yasuhisa Hara',
      'The Mind-Gut Connection - Emeran Mayer',
    ],
    sideProjects: [],
    personal: [
      'Ristrutturazione della nostra nuova casa - quasi finita, ultimi dettagli e pulizie, trasloco previsto a ottobre',
    ],
    history: [
      {
        quarter: 'Q2 2026',
        learning: [
          {
            text: '<a href="https://www.deeplearning.ai/courses/ai-agentic-design-patterns-with-autogen/" target="_blank" rel="noopener noreferrer">Agentic AI</a> di Andrew Ng',
            status: 'completed',
            comment: 'Ottimo corso per rilasciare un LLM che prende decisioni, in produzione, in modo sicuro e controllato',
          },
          {
            text: 'Claude Code in Action, dato che Mollie ora offre Claude Code invece del solo Copilot',
            status: 'dropped',
            comment: 'Sto imparando direttamente sul campo',
          },
        ],
        reading: [
          { text: 'One Piece - Eiichiro Oda', status: 'ongoing' },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing' },
          {
            text: 'Fino alla fine del tempo - Brian Greene',
            status: 'dropped',
            comment: 'Non è così coinvolgente rispetto ad altri libri di Greene',
          },
        ],
        sideProjects: [
          {
            text: 'Essere più presente su <a href="https://www.linkedin.com/in/alessandroromano92" target="_blank" rel="noopener noreferrer">LinkedIn</a>',
            status: 'dropped',
            comment: 'Continua a non piacermi LinkedIn e ho altre priorità',
          },
        ],
        personal: [
          {
            text: 'Ristrutturazione della nostra nuova casa - iniziato il piano principale',
            status: 'ongoing',
            comment: 'Quasi finita, rimangono pulizie e ultimi dettagli, trasferimento previsto a ottobre',
          },
          {
            text: 'Allenamento di calisthenics 2-3 volte a settimana, difficoltà crescente',
            status: 'dropped',
            comment: 'Troppo caldo',
          },
          {
            text: 'Affrontando una disbiosi intestinale e seguendo una dieta specifica su indicazione del medico',
            status: 'completed',
            comment: 'Persi 7kg, ora in fase di stabilizzazione',
          },
          {
            text: 'Giocando a Octopath Traveler 0',
            status: 'dropped',
            comment: 'Bel gioco, ma preferisco aspettare Final Fantasy Resonance',
          },
          { text: 'Giocando a Super Mario Ace Tennis', status: 'completed' },
          { text: 'Goduta una vacanza in Abruzzo', status: 'completed' },
        ],
      },
      {
        quarter: 'Q1 2026',
        learning: [
          {
            text: '<a href="https://www.deeplearning.ai/courses/ai-agentic-design-patterns-with-autogen/" target="_blank" rel="noopener noreferrer">Agentic AI</a> di Andrew Ng',
            status: 'ongoing',
            comment: "Manca l'ultimo capitolo, tanto valore da questo corso già applicato ad alcuni Agent in produzione in Mollie",
          },
        ],
        reading: [
          {
            text: 'One Piece - Eiichiro Oda',
            status: 'ongoing',
            comment: "Vicino al volume 105, Sanji ha sbloccato l'Ifrit Jamble",
          },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing', comment: 'Volume 18' },
          {
            text: 'The Boys - Garth Ennis',
            status: 'completed',
            comment: 'Una storia fantastica che continua a colpirti allo stomaco fino alla fine, curioso di vedere anche il finale della serie TV',
          },
          {
            text: 'Fino alla fine del tempo - Brian Greene',
            status: 'ongoing',
            comment: 'Non mi piace il modo in cui è scritto',
          },
          {
            text: "The Software Engineer's Guidebook - Gergely Orosz",
            status: 'dropped',
            comment: 'Lo riprenderò in un altro momento della mia vita',
          },
          {
            text: 'Understanding Distributed Systems - Roberto Vitillo',
            status: 'dropped',
            comment: 'Lo riprenderò in un altro momento',
          },
        ],
        sideProjects: [
          {
            text: 'Essere più presente su <a href="https://www.linkedin.com/in/alessandroromano92" target="_blank" rel="noopener noreferrer">LinkedIn</a>',
            status: 'ongoing',
            comment: 'Non mi piace ancora questo social network, ma i miei follower stanno aumentando',
          },
        ],
        personal: [
          {
            text: 'Ristrutturazione della nostra nuova casa - attualmente al lavoro sul piano interrato',
            status: 'ongoing',
            comment: 'Piano interrato completato, iniziato il piano principale',
          },
          {
            text: 'Allenamento leggero di calisthenics ogni mattina',
            status: 'ongoing',
            comment: 'Non ogni mattina, 2-3 volte a settimana, difficoltà crescente',
          },
        ],
      },
      {
        quarter: 'Q4 2025',
        learning: [
          { text: 'Sperimentando utilizzo di AI Agents per automatizzare processi "noiosi"', status: 'ongoing' },
          {
            text: 'Seguendo il progetto 30 days of AI',
            status: 'dropped',
            comment: 'Richiedeva più di 30 minuti al giorno',
          },
        ],
        reading: [
          { text: "L'ultimo segreto - Dan Brown", status: 'completed', comment: 'Non il miglior libro di Dan Brown' },
          {
            text: 'Thinking Fast and Slow - Daniel Kahneman',
            status: 'dropped',
            comment: 'Sembrava ripetitivo, ho trovato libri più interessanti',
          },
          { text: 'Kingdom - Yasuhisa Hara', status: 'ongoing' },
          { text: 'One Piece - Eiichiro Oda', status: 'ongoing' },
        ],
        sideProjects: [
          {
            text: 'Preparando il talk "3 Career Tips Nobody Talks About" per DevFest e Codemotion Milan',
            status: 'completed',
            comment: 'Ho ottenuto un rating di 4.8/5 a Codemotion!',
          },
          { text: 'Lavorando ai TODO di questo sito', status: 'ongoing' },
        ],
        personal: [
          { text: 'Passo tempo di qualità con i miei due bambini, scoprendo nuovi parchi giochi', status: 'ongoing' },
          {
            text: 'Definendo i lavori di ristrutturazione per la nostra nuova casa',
            status: 'completed',
            comment: 'Iniziati i lavori veri!',
          },
          { text: 'Ritornare a correre a 5:30min/km', status: 'ongoing' },
          {
            text: 'Giocato Final Fantasy VI Pixel Remaster',
            status: 'completed',
            comment: "Un'Opera interattiva, mi è piaciuto tantissimo!",
          },
          {
            text: 'Giocato Resident Evil 4 Remake',
            status: 'completed',
            comment: "Apprezzati alcuni miglioramenti al gameplay, ma preferisco l'originale",
          },
        ],
      },
    ],
  },
};

export function nowContent(language: SupportedLanguage): NowContent {
  return content[language];
}
