import { getCollection, type CollectionEntry } from 'astro:content';
import type { SupportedLanguage } from '../types/i18n';
import { deckPdfUrl, deckUrl } from './deck-url.ts';

export interface PresentationInfo {
  slug: string;
  title: string;
  description?: string;
  language: SupportedLanguage;
  url: string;
  pdfUrl: string;
}

export function extractBlogPostSlugFromPathname(pathname: string): string {
  const pathParts = pathname.split('/').filter(part => part.length > 0);
  return pathParts[pathParts.length - 1];
}

export async function findPresentationByBlogPost(
  pathname: string,
  language: SupportedLanguage
): Promise<PresentationInfo | null> {
  try {
    const blogPostSlug = extractBlogPostSlugFromPathname(pathname);

    if (!blogPostSlug) {
      return null;
    }

    const presentations = await getCollection('presentations');

    const presentation = presentations.find((p: CollectionEntry<'presentations'>) =>
      p.data.blogPostSlug === blogPostSlug &&
      p.data.language === language
    );

    if (!presentation) {
      return null;
    }

    return {
      slug: presentation.id,
      title: presentation.data.title,
      description: presentation.data.description,
      language: presentation.data.language,
      url: deckUrl(blogPostSlug, language),
      pdfUrl: deckPdfUrl(blogPostSlug, language),
    };
  } catch (error) {
    console.warn(`Error checking for presentation: ${error}`);
    return null;
  }
}
