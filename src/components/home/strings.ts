import type { SupportedLanguage } from '../../types/i18n';

export interface Snap {
  image: 'rpg' | 'onePiece' | 'running' | 'speaking';
  alt: string;
  caption: string;
}

export interface HomeStrings {
  pageTitle: string;
  pageDescription: string;
  role: string;
  family: string;
  title: [string, string, string];
  lede: string;
  readBlog: string;
  readStory: string;
  letsTalk: string;
  portraitAlt: string;
  factsLabel: string;
  facts: string[];
  latestWriting: string;
  aboutLabel: string;
  aboutTitle: string;
  aboutText: string[];
  moreAbout: string;
  now: string;
  snapsLabel: string;
  snaps: Snap[];
  picksTitle: string;
  picksIntro: string;
  issueLink: (issue: number, days: string) => string;
  commitsTitle: string;
  allCommits: string;
  commitsError: string;
  noCommits: string;
}

const STRINGS: Record<SupportedLanguage, HomeStrings> = {
  en: {
    pageTitle: 'Home',
    pageDescription:
      "I'm a Software Engineering Manager addicted to details and obsessed with how things work: from Cloud services to human relationships. Since my first Hello World in RPG Maker, I have come to believe that being an Engineer is much more than coding.",
    role: 'Senior Engineering Manager at Mollie',
    family: 'Father of two',
    title: ['Insightful.', 'Precise.', 'Human.'],
    lede: "I'm addicted to details and obsessed with how things work, from cloud services to human relationships. Since my first Hello World in RPG Maker, I've believed that being an engineer is much more than coding.",
    readBlog: 'Read the blog',
    readStory: 'Read my story',
    letsTalk: "Let's talk",
    portraitAlt: 'Alessandro Romano, smiling, arms crossed',
    factsLabel: 'A few things about me',
    facts: [
      'Runner',
      'Tennis player for many years',
      'One Piece reader for 20+ years',
      'First engine: RPG Maker 2000',
      'Learned English from Pokémon Yellow',
      'Astrophysics and quantum physics for fun',
      'Recovering perfectionist',
      'Pragmatic optimist',
      'Keeps his word',
    ],
    latestWriting: 'Latest writing',
    aboutLabel: 'About me',
    aboutTitle: 'More than an engineering manager.',
    aboutText: [
      'At five I had taught myself to read by pestering my parents to read me cartoon titles and the words on cookie boxes. An old Pentium II and RPG Maker 2000 did the rest: I was building pixel-art games long before I knew that was software engineering.',
      'That curiosity became a career. At lastminute.com I moved 300k customers to a new login with zero downtime. At Banca AideXa I built the engineering team from zero to 18 people. Today at Mollie I lead the engineers who fight financial crime, and the Milan hub I look after grew from 8 to more than 70 people in a year.',
      "Away from work I'm a husband and a father of two who still runs, still follows One Piece after twenty years, and still gets lost in questions about time, matter and how the Universe began.",
    ],
    moreAbout: 'More about me',
    now: "What I'm up to now",
    snapsLabel: 'Four moments from my story',
    snaps: [
      { image: 'rpg', alt: 'The map editor of RPG Maker 2000', caption: 'My first engine: RPG Maker 2000' },
      { image: 'onePiece', alt: 'Luffy from One Piece holding his straw hat', caption: 'One Piece, for more than 20 years' },
      { image: 'running', alt: 'Me running in a road race', caption: 'Still running' },
      { image: 'speaking', alt: 'Me speaking on stage at a community day', caption: 'On stage' },
    ],
    picksTitle: 'Weekly picks',
    picksIntro:
      'Every week I go through the tech newsletters I follow and keep only what I think engineering leaders should read. If it is here, I have read it.',
    issueLink: (issue, days) => `Issue #${issue}, ${days}`,
    commitsTitle: 'Latest commits',
    allCommits: 'All commits on GitHub',
    commitsError: 'Unable to load latest commits',
    noCommits: 'No recent commits found',
  },
  it: {
    pageTitle: 'Home',
    pageDescription:
      'Sono un Engineering Manager ossessionato dai dettagli e da come funzionano le cose: dai servizi Cloud alle relazioni umane. Dal mio primo Hello World in RPG Maker, sono arrivato a credere che essere un Ingegnere sia molto più che programmare.',
    role: 'Senior Engineering Manager in Mollie',
    family: 'Papà di due bambini',
    title: ['Perspicace.', 'Preciso.', 'Umano.'],
    lede: 'Sono ossessionato dai dettagli e da come funzionano le cose, dai servizi cloud alle relazioni umane. Dal mio primo Hello World in RPG Maker, sono convinto che essere un ingegnere sia molto più che programmare.',
    readBlog: 'Leggi il blog',
    readStory: 'Leggi la mia storia',
    letsTalk: 'Parliamone',
    portraitAlt: 'Alessandro Romano, sorridente, a braccia conserte',
    factsLabel: 'Qualche cosa su di me',
    facts: [
      'Runner',
      'Tennista per molti anni',
      'Lettore di One Piece da più di 20 anni',
      'Primo engine: RPG Maker 2000',
      "Ho imparato l'inglese con Pokémon Giallo",
      'Astrofisica e fisica quantistica per passione',
      'Perfezionista in via di guarigione',
      'Ottimista pragmatico',
      'Mantiene la parola data',
    ],
    latestWriting: 'Ultimi post',
    aboutLabel: 'Chi sono',
    aboutTitle: 'Più di un engineering manager.',
    aboutText: [
      'A cinque anni avevo imparato a leggere da solo, tormentando i miei genitori perché mi leggessero i titoli dei cartoni animati e le scritte sulle scatole dei biscotti. Un vecchio Pentium II e RPG Maker 2000 hanno fatto il resto: creavo giochi in pixel art molto prima di sapere che quella era ingegneria del software.',
      "Quella curiosità è diventata una carriera. In lastminute.com ho migrato 300 mila clienti a un nuovo login senza un minuto di downtime. In Banca AideXa ho costruito il team di ingegneria da zero a 18 persone. Oggi in Mollie guido gli ingegneri che combattono il crimine finanziario, e l'hub di Milano che seguo è cresciuto da 8 a più di 70 persone in un anno.",
      "Fuori dal lavoro sono un marito e un papà di due bambini che corre ancora, segue ancora One Piece dopo vent'anni e si perde ancora nelle domande sul tempo, sulla materia e su come è nato l'Universo.",
    ],
    moreAbout: 'Scopri di più su di me',
    now: 'Cosa sto facendo ora',
    snapsLabel: 'Quattro momenti della mia storia',
    snaps: [
      { image: 'rpg', alt: "L'editor di mappe di RPG Maker 2000", caption: 'Il mio primo engine: RPG Maker 2000' },
      { image: 'onePiece', alt: 'Luffy di One Piece con il suo cappello di paglia', caption: 'One Piece, da più di 20 anni' },
      { image: 'running', alt: 'Io durante una gara su strada', caption: 'Corro ancora' },
      { image: 'speaking', alt: 'Io sul palco a un community day', caption: 'Sul palco' },
    ],
    picksTitle: 'Weekly Picks',
    picksIntro:
      "Ogni settimana passo in rassegna le newsletter tech che seguo e tengo solo quello che secondo me un engineering leader dovrebbe leggere. Se è qui, l'ho letto.",
    issueLink: (issue, days) => `Numero #${issue}, ${days}`,
    commitsTitle: 'Ultimi commit',
    allCommits: 'Tutti i commit su GitHub',
    commitsError: 'Impossibile caricare gli ultimi commit',
    noCommits: 'Nessun commit recente trovato',
  },
};

export function homeStrings(language: SupportedLanguage): HomeStrings {
  return STRINGS[language];
}
