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

export interface PostStrings {
  backToBlog: string;
  presentation: string;
  presentationTitle: string;
  tldr: string;
  keyPoints: string;
  translate: string;
  translateTo: string;
  translation: string;
  aiNote: string;
  learnMore: string;
  learnMoreUrl: string;
  downloading: string;
  sheetError: string;
  sheetFoot: string;
  close: string;
  onThisPage: string;
  topics: string;
  enlarge: string;
  enlargedImage: string;
  end: (contactUrl: string) => string;
}

const POST_STRINGS: Record<SupportedLanguage, PostStrings> = {
  en: {
    backToBlog: 'Blog',
    presentation: 'Presentation',
    presentationTitle: 'View as presentation',
    tldr: 'TL;DR',
    keyPoints: 'Key Points',
    translate: 'Translate',
    translateTo: 'Translate to {language}',
    translation: 'Translation',
    aiNote:
      'Experimental: summarize or translate this post using AI running entirely on your device. No data leaves your browser.',
    learnMore: 'Learn more about Built-in AI APIs',
    learnMoreUrl: '/posts/built-in-browser-ai',
    downloading: 'Downloading AI model to your device…',
    sheetError: 'Something went wrong. The AI model may not be ready yet. Please try again.',
    sheetFoot: 'runs on your device',
    close: 'Close',
    onThisPage: 'On this page',
    topics: 'Topics',
    enlarge: 'Enlarge image',
    enlargedImage: 'Enlarged image',
    end: (contactUrl) =>
      `If this article was useful to you, share it with whoever might benefit from it. And if you want <strong>to discuss</strong> these topics, <a href="${contactUrl}">write to me</a>.`,
  },
  it: {
    backToBlog: 'Blog',
    presentation: 'Presentazione',
    presentationTitle: 'Visualizza come presentazione',
    tldr: 'In breve',
    keyPoints: 'Punti chiave',
    translate: 'Traduci',
    translateTo: 'Traduci in {language}',
    translation: 'Traduzione',
    aiNote:
      'Sperimentale: riassumi o traduci questo articolo con AI che gira interamente sul tuo dispositivo. Nessun dato lascia il tuo browser.',
    learnMore: 'Scopri le Built-in AI APIs',
    learnMoreUrl: '/posts/it/built-in-browser-ai',
    downloading: 'Download del modello AI in corso…',
    sheetError: 'Qualcosa è andato storto. Il modello AI potrebbe non essere ancora pronto. Riprova.',
    sheetFoot: 'gira sul tuo dispositivo',
    close: 'Chiudi',
    onThisPage: 'In questa pagina',
    topics: 'Argomenti',
    enlarge: 'Ingrandisci immagine',
    enlargedImage: 'Immagine ingrandita',
    end: (contactUrl) =>
      `Se questo articolo ti è stato utile, condividilo con chi potrebbe beneficiarne. E se vuoi <strong>discutere</strong> di questi temi, <a href="${contactUrl}">scrivimi</a>.`,
  },
};

export function postStrings(language: SupportedLanguage): PostStrings {
  return POST_STRINGS[language];
}
