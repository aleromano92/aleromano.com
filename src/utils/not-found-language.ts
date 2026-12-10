import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../types/i18n';
import { getLanguageFromURL } from './i18n';

type Host = string | null | undefined;

function pageOfThisSite(referer: string | null, hosts: readonly Host[]): URL | null {
  if (!referer || !URL.canParse(referer)) return null;
  const page = new URL(referer);
  return hosts.includes(page.host) ? page : null;
}

export function notFoundLanguage(
  requestUrl: string | URL,
  referer: string | null,
  publicHosts: readonly Host[] = [],
): SupportedLanguage {
  const request = new URL(requestUrl);
  const asked = getLanguageFromURL(request.pathname);
  if (asked !== DEFAULT_LANGUAGE) return asked;
  const previous = pageOfThisSite(referer, [request.host, ...publicHosts]);
  return previous ? getLanguageFromURL(previous.pathname) : DEFAULT_LANGUAGE;
}
