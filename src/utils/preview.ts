export interface PreviewBanner {
  text: string;
  href: string;
}

const PULL_REQUESTS_URL = 'https://github.com/aleromano92/aleromano.com/pull';
const PR_NUMBER = /^\d+$/;
const SHORT_SHA_LENGTH = 7;

export function previewBanner(pr: string | undefined, sha: string | undefined): PreviewBanner | null {
  if (!pr || !PR_NUMBER.test(pr)) return null;

  const label = sha ? `PR #${pr} · ${sha.slice(0, SHORT_SHA_LENGTH)}` : `PR #${pr}`;
  return {
    text: `Preview · ${label}`,
    href: `${PULL_REQUESTS_URL}/${pr}`,
  };
}
