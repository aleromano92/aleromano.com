export interface RouteResult {
  path: string;
  status: number;
}

export const SMOKE_ROUTES = [
  '/',
  '/about',
  '/blog',
  '/contact',
  '/it',
  '/it/about',
  '/it/blog',
  '/it/contact',
  '/rss.xml',
  '/llms.txt',
  '/robots.txt',
  '/posts/3-career-tips/present/',
  '/posts/about-this-site/present/',
];

const PROBLEM_LINE = /\[(WARN|ERROR)\]/;

export function logProblems(log: string): string[] {
  return log.split('\n').filter((line) => PROBLEM_LINE.test(line));
}

export function firstPostPath(html: string, prefix: string): string | undefined {
  const links = html.matchAll(/href="([^"#?]+)"/g);
  for (const [, href] of links) {
    const slug = href.startsWith(prefix) ? href.slice(prefix.length) : '';
    if (slug !== '' && slug.split('/')[0] !== 'tags') return href;
  }
  return undefined;
}

export function smokeFailures(results: readonly RouteResult[], log: string): string[] {
  const badRoutes = results.filter((result) => result.status !== 200).map((result) => `GET ${result.path} → ${result.status}`);
  return [...badRoutes, ...logProblems(log).map((line) => `log: ${line}`)];
}
