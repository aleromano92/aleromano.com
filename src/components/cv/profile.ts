export interface Study {
  degree: string;
  field: string;
  school: string;
  period: string;
}

export interface Talk {
  year: number;
  event: string;
}

export const profile = {
  name: 'Alessandro Romano',
  tagline: 'Insightful. Precise. Human.',
  facts: ['Senior Engineering Manager, Father of 2', 'Milan, Lombardy, Italy'],
  summary: [
    'I love to help people collaborate better.',
    "I'm addicted to details and obsessed with how things work: from Cloud services to human relationships. Since my first Hello World in RPG Maker, I have come to believe that being an Engineer is much more than coding.",
    'I strongly believe people come before processes and tools and I think great Team Work wins over individual contribution.',
  ],
  skills: [
    'Engineering leadership & people management (multi-team growth, hiring)',
    'Financial crime, risk, fraud & dispute management',
    'ML/AI in production (monitoring, decisioning, anomaly detection)',
    'Systems design & scalability (real-time monitoring, low-latency)',
    'Product delivery & roadmap execution (MVP to scale)',
    'Cross-functional stakeholder management (Legal, Compliance, Product)',
    'Data & observability (ETL pipelines, monitoring, SLIs/SLOs)',
    'Cost optimization & vendor strategy (build vs buy, savings)',
    'API strategy & platform thinking',
    'Change management & org scaling',
  ],
  education: [
    {
      degree: 'Bachelor Degree',
      field: 'Information Technology',
      school: "Università degli Studi dell'Insubria",
      period: '2013-03 - 2018-01',
    },
    {
      degree: 'Diploma',
      field: 'Computer Expert specialized in Web technologies',
      school: 'I.S.I.S J.M. Keynes',
      period: '2006-09 - 2011-01',
    },
  ] satisfies Study[],
  talks: [
    { year: 2025, event: 'Codemotion (Milan)' },
    { year: 2024, event: 'Community Day (Milan)' },
    { year: 2023, event: 'Class CNBC (Milan)' },
    { year: 2022, event: 'CTO Mastermind (Milan)' },
    { year: 2018, event: 'Devoxx (Lugano)' },
  ] satisfies Talk[],
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alessandroromano92' },
    { label: 'GitHub', href: 'https://github.com/aleromano92' },
  ],
  website: 'https://aleromano.com',
  sections: {
    summary: 'Summary',
    work: 'Work Experience',
    skills: 'Key Skills',
    education: 'Education',
    talks: 'Speaker',
  },
};

export function printedAddress(address: string): string {
  return address.replace(/^https?:\/\/(www\.)?/, '');
}
