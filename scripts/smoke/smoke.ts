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

export type Getter = (route: string) => Promise<{ status: number; body: string }>;

export async function visitRoutes(get: Getter): Promise<RouteResult[]> {
  const results: RouteResult[] = [];
  const pages = new Map<string, string>();
  for (const route of SMOKE_ROUTES) {
    const { status, body } = await get(route);
    results.push({ path: route, status });
    pages.set(route, body);
  }
  const posts = [firstPostPath(pages.get('/blog') ?? '', '/posts/'), firstPostPath(pages.get('/it/blog') ?? '', '/posts/it/')];
  for (const post of posts) {
    if (post === undefined) continue;
    results.push({ path: post, status: (await get(post)).status });
  }
  return results;
}

export function dockerfileNodeMajor(dockerfile: string): string | undefined {
  return /^FROM\s+\S*node:(\d+)/m.exec(dockerfile)?.[1];
}

export function nodeVersionFailures(expectedMajor: string | undefined, runningVersion: string): string[] {
  if (expectedMajor === undefined) return ['the Dockerfile names no Node base image'];
  const running = runningVersion.trim();
  return running.startsWith(`v${expectedMajor}.`) ? [] : [`the container runs Node ${running || 'unknown'}, the Dockerfile asks for ${expectedMajor}`];
}
