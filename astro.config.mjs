import { defineConfig, fontProviders } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import rehypeExternalLinks from 'rehype-external-links';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

if (import.meta.env.DEV || process.env.NODE_ENV === 'development') {
  await import('./src/mocks/node.ts');
}

function fontFile(family, axis, style) {
  return `@fontsource-variable/${family}/files/${family}-latin-${axis}-${style}.woff2`;
}

export default defineConfig({
  output: 'server',

  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Fraunces',
      cssVariable: '--face-display',
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
      options: {
        variants: [
          { src: [fontFile('fraunces', 'opsz', 'normal')], weight: '100 900', style: 'normal' },
          { src: [fontFile('fraunces', 'opsz', 'italic')], weight: '100 900', style: 'italic' },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Nunito Sans',
      cssVariable: '--face-body',
      fallbacks: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      options: {
        variants: [
          { src: [fontFile('nunito-sans', 'wght', 'normal')], weight: '200 1000', style: 'normal' },
          { src: [fontFile('nunito-sans', 'wght', 'italic')], weight: '200 1000', style: 'italic' },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Fira Code',
      cssVariable: '--face-mono',
      fallbacks: ['ui-monospace', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
      options: {
        variants: [{ src: [fontFile('fira-code', 'wght', 'normal')], weight: '300 700', style: 'normal' }],
      },
    },
  ],

  adapter: node({
    mode: 'standalone'
  }),

  integrations: [sitemap({
    i18n: {
      defaultLocale: 'en',
      locales: {
        en: 'en',
        it: 'it',
      }
    },
    filter: (page) => !page.includes('/api/'),
    changefreq: 'weekly',
    priority: 0.7,
    serialize(item) {
      const pathname = new URL(item.url).pathname;
      const match = pathname.match(/^\/posts\/(?:(it)\/)?(.+)$/);
      if (match) {
        const lang = match[1] ?? 'en';
        const slug = match[2].replace(/\/$/, '');
        const filePath = join(process.cwd(), 'src/content/blog', lang, `${slug}.md`);
        if (existsSync(filePath)) {
          const raw = readFileSync(filePath, 'utf-8');
          const pubDateMatch = raw.match(/^pubDate:\s*(.+)$/m);
          if (pubDateMatch) {
            return { ...item, lastmod: new Date(pubDateMatch[1].trim()) };
          }
        }
      }
      return item;
    },
  })],

  markdown: {
    shikiConfig: {
      theme: 'night-owl',
      langs: [
        'typescript',
        'javascript',
        'jsx',
        'json',
        'bash',
        'sh',
        'diff',
        'plaintext'
      ],
      wrap: true
    },
    rehypePlugins: [
      [rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] }]
    ]
  },

  site: 'https://aleromano.com',

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'it'],
    routing: {
      prefixDefaultLocale: false,
      strategy: 'prefix-other-locales'
    },
    fallback: {
      it: 'en'
    }
  }
});