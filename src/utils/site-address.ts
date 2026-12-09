export const SITE_ORIGIN = 'https://aleromano.com';

export function publicAddress(address: string | URL): string {
  const { pathname } = new URL(address, SITE_ORIGIN);
  return new URL(pathname, SITE_ORIGIN).href;
}
