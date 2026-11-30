import { getCollection } from 'astro:content';
import { getLocalizedPostUrl } from '../utils/posts';
import { issueLlmsLine } from '../utils/picks/feed';
import { sortNewestFirst } from '../utils/picks/issues';

export async function GET() {
  const posts = await getCollection('blog', ({ data }) => data.language === 'en');
  const sorted = posts.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());

  const lines: string[] = [
    '# Alessandro Romano',
    '',
    "> Alessandro Romano's thoughts.",
    '',
    '## Blog Posts',
    '',
  ];

  for (const post of sorted) {
    const url = getLocalizedPostUrl(post);
    lines.push(`- [${post.data.title}](${url}.md): ${post.data.description}`);
  }

  const issues = sortNewestFirst(await getCollection('picks'));
  if (issues.length > 0) {
    lines.push('', '## Weekly Picks', '', 'The articles I think engineering leaders should read each week.', '');
    lines.push(...issues.map((entry) => issueLlmsLine(entry.id, entry.data)));
  }

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

export const prerender = true;
