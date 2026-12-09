import type { SupportedLanguage } from '../../types/i18n';

export type Company = 'mollie' | 'aidexa' | 'lastminute';

export interface Job {
  company: Company;
  name: string;
  role: string;
  period: string;
  current?: boolean;
  description: string[];
  achievements: string[];
}

const jobs: Record<SupportedLanguage, Job[]> = {
  en: [
    {
      company: 'mollie',
      name: 'Mollie',
      role: 'Senior Engineering Manager & Milan Hub Site Lead',
      period: 'December 2023 - Present',
      current: true,
      description: [
        'I am the technical leader in the domain that monitors and prevents financial crimes such as money laundering and terrorism financing. Here my Software Engineers work closely with Data Analysts and Scientists as our detection systems are based on both deterministic queries and, especially, Machine Learning models.',
        'Additionally, as Milan Hub Site Lead, I handle all bureaucratic and operational matters, with the goal of making the Hub experience the best for all employees.',
      ],
      achievements: [
        'Internalized all monitoring and alerting tools related to financial crimes, combining deterministic and Machine Learning approaches',
        'Defined the technological strategy supporting the Product vision in a highly regulated department',
        'Built cross-functional engineering teams managing millions of transactions per day',
        'Implemented engineering practices focused on team growth and technical excellence',
        'Led the growth of Milan Hub from 8 to 70+ employees in just 1 year, including setting up a new office in downtown Milan',
      ],
    },
    {
      company: 'aidexa',
      name: 'Banca AideXa',
      role: 'Head of Engineering',
      period: 'October 2020 - December 2023',
      description: [
        'Built from scratch an engineering team (and culture) at a fully digital bank, managing software development to support all projects: from the Instant Lending process for SMEs to internal integrations between HubSpot and Core Banking.',
      ],
      achievements: [
        'Built and led an amazing engineering team from scratch, growing from 0 to 18 people in less than 3 years (including external consultants)',
        'Launched and iterated on Instant Lending product achieving product-market fit in 6 months, combining Software Engineering and Machine Learning models',
        'Automated KYC processes using SPID recognition, reducing workload for the Operations team',
        'Defined Software Engineering guidelines, promoting eXtreme Programming techniques',
        'Managed a budget of 2+ million euros working closely with COO and CFO',
        'Implemented Policies and Procedures making extensive use of technology and automation to be compliant without excessive bureaucracy',
      ],
    },
    {
      company: 'lastminute',
      name: 'lastminute.com',
      role: 'Software Engineer → Engineering Manager',
      period: 'January 2017 - September 2020',
      description: [
        'I joined as a shy, young, and inexperienced Software (front-end) Engineer and left as an Engineering Manager who handled critical situations like refunds associated with the COVID era.',
        'I focused on the Customer Area, aiming to provide the best possible experience to all customers who had a booking with us.',
      ],
      achievements: [
        'Built the Login Widget, a reusable component for authentication across every part of the website',
        'Migrated 300k customers from weg.de (proprietary auth system) to lastminute.com with 0 downtime',
        'Implemented Google One-Tap Login, significantly increasing logged-in users',
        'Led a team for the first time with 5 people (later growing to multiple teams up to 12 people), laying the foundation for my Engineering Manager career',
        'Struck by lightning on the road to Clean Code and eXtreme Programming, using pair programming and code reviews to grow team skills',
      ],
    },
  ],
  it: [
    {
      company: 'mollie',
      name: 'Mollie',
      role: 'Senior Engineering Manager & Milan Hub Site Lead',
      period: 'Dicembre 2023 - Presente',
      current: true,
      description: [
        'Sono la guida tecnica nel dominio che si occupa di monitorare e prevenire crimini finanziari come il riciclaggio di denaro e il finanziamento al terrorismo. Qui i miei Software Engineers lavorano a strettissimo contatto con Data Analysts e Scientists in quanto i nostri sistemi di rilevamento si basano sia su query deterministiche ma anche e soprattutto su modelli di Machine Learning.',
        "Inoltre, come Milan Hub Site Lead, mi occupo di tutte le questioni burocratiche e non, con l'obiettivo di rendere l'esperienza presso l'Hub la migliore per tutti i dipendenti.",
      ],
      achievements: [
        'Internalizzato tutti i strumenti di monitoraggio e alerting collegati ai crimini finanziari, combinando approcci deterministici e di Machine Learning',
        'Definita la strategia tecnologica a supporto della visione di Prodotto in un dipartimento altamente regolamentato',
        'Costruito team di ingegneria cross-funzionali che gestiscono milioni di transazioni al giorno',
        'Implementato pratiche ingegneristiche focalizzate sulla crescita del team ed eccellenza tecnica',
        'Guidato la crescita del Milan Hub da 8 a 70+ dipendenti in solo 1 anno, incluso il setup di un nuovo ufficio in centro a Milano',
      ],
    },
    {
      company: 'aidexa',
      name: 'Banca AideXa',
      role: 'Head of Engineering',
      period: 'Ottobre 2020 - Dicembre 2023',
      description: [
        'Ho costruito da zero un team (e una cultura) di ingegneria in una banca completamente digitale, gestendo lo sviluppo software a supporto di tutti i progetti: dal processo di Instant Lending per le PMI alle integrazioni interne tra HubSpot e il Core Banking.',
      ],
      achievements: [
        'Costruito e guidato un fantastico team di ingegneria da zero, crescendo da 0 a 18 persone in meno di 3 anni (includendo anche consulenti esterni)',
        'Lanciato e iterato sul prodotto di Instant Lending raggiungendo il product-market fit in 6 mesi, combinando Software Engineering e modelli di Machine Learning',
        'Automatizzato i processi KYC usando il riconoscimento con SPID, riducendo il carico di lavoro per il team di Operations',
        'Definito le linee guida di Software Engineering, promuovendo tecniche di eXtreme Programming',
        'Gestito un budget da 2+ milioni di euro lavorando a stretto contatto con COO e CFO',
        'Implementato Policy e Procedure facendo largo uso di tecnologia e automazioni per essere compliant senza eccedere nella burocrazia',
      ],
    },
    {
      company: 'lastminute',
      name: 'lastminute.com',
      role: 'Software Engineer → Engineering Manager',
      period: 'Gennaio 2017 - Settembre 2020',
      description: [
        "Sono entrato come un timido, giovane e inesperto Software (front-end) Engineer e ne sono uscito come Engineering Manager che ha gestito situazioni critiche come i rimborsi associati all'era COVID.",
        'Mi sono occupato di Customer Area, puntando a dare la migliore esperienza possibile a tutti i clienti che avevano una prenotazione con noi.',
      ],
      achievements: [
        "Realizzato il Login Widget, componente riutilizzabile per l'autenticazione in ogni parte del sito",
        'Migrato 300k clienti da weg.de (sistema auth proprietario) a lastminute.com con 0 downtime',
        'Implementato Google One-Tap Login, aumentando considerabilmente gli utenti loggati',
        'Guidato per la prima volta un team di 5 persone (poi diventati più team fino a 12 persone), gettando le basi per la mia carriera di Engineering Manager',
        'Fulminato sulla via del Clean Code ed eXtreme Programming, usando il pair programming e le code reviews per far crescere le competenze del team',
      ],
    },
  ],
};

export function relevantJobs(language: SupportedLanguage): Job[] {
  return jobs[language];
}
