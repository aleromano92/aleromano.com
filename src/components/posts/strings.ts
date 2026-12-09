import type { SupportedLanguage } from '../../types/i18n';

export interface BlogStrings {
  title: string;
  description: string;
  lede: string;
  all: string;
  topics: string;
  topicsLede: string;
  topicsLabel: string;
  backToBlog: string;
  empty: string;
  postCount: (count: number) => string;
  allTopics: (count: number) => string;
  allPosts: (count: number) => string;
  postsAbout: (topic: string) => string;
  postsAboutDescription: (topic: string) => string;
}

const STRINGS: Record<SupportedLanguage, BlogStrings> = {
  en: {
    title: 'Blog',
    description: `Alessandro Romano's thoughts.`,
    lede: 'My thoughts on various topics.',
    all: 'All',
    topics: 'Topics',
    topicsLede: 'Browse all topics covered in the blog posts.',
    topicsLabel: 'Topics',
    backToBlog: 'Blog',
    empty: 'No posts found.',
    postCount: (count) => `${count} ${count === 1 ? 'post' : 'posts'}`,
    allTopics: (count) => `All ${count} topics`,
    allPosts: (count) => `All ${count} posts`,
    postsAbout: (topic) => `Posts about “${topic}”`,
    postsAboutDescription: (topic) => `Browse all blog posts tagged with "${topic}".`,
  },
  it: {
    title: 'Blog',
    description: 'I pensieri di Alessandro Romano.',
    lede: 'I miei pensieri su vari argomenti.',
    all: 'Tutti',
    topics: 'Argomenti',
    topicsLede: 'Esplora tutti gli argomenti trattati negli articoli del blog.',
    topicsLabel: 'Argomenti',
    backToBlog: 'Blog',
    empty: 'Nessun articolo trovato.',
    postCount: (count) => `${count} post`,
    allTopics: (count) => `Tutti i ${count} argomenti`,
    allPosts: (count) => `Tutti i ${count} post`,
    postsAbout: (topic) => `Post su “${topic}”`,
    postsAboutDescription: (topic) => `Esplora tutti gli articoli del blog taggati con "${topic}".`,
  },
};

export function blogStrings(language: SupportedLanguage): BlogStrings {
  return STRINGS[language];
}
