import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { LANGUAGES } from './types/i18n';
import { roleSchema } from './utils/cv';
import { publishedIssueSchema } from './utils/picks/schema';
import { deckSchema, listDecks } from './utils/decks.ts';

const supportedLanguages = Object.keys(LANGUAGES);

const blogCollection = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/blog',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.date(),
    author: z.string(),
    image: z.object({
      url: image(),
      alt: z.string()
    }).optional(),
    tags: z.array(z.string()),
    language: z.enum(supportedLanguages as [string, ...string[]]),
    originalLink: z.string().optional(),
  })
});

const presentationsCollection = defineCollection({
  loader: () => listDecks().map(({ file: _file, ...deck }) => deck),
  schema: deckSchema,
});

const picksCollection = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/picks' }),
  schema: publishedIssueSchema,
});

const cvCollection = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/cv' }),
  schema: roleSchema,
});

export const collections = {
  'blog': blogCollection,
  'presentations': presentationsCollection,
  'picks': picksCollection,
  'cv': cvCollection,
}; 