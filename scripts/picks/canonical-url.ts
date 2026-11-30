const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'igshid',
  'mc_cid',
  'mc_eid',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'ref',
  'ref_src',
  'publication_id',
  'post_id',
  'isfreemail',
  'triedredirect',
]);

const HOST_SPECIFIC_PARAMS: Array<{ host: RegExp; params: Set<string> }> = [
  { host: /(^|\.)substack\.com$/, params: new Set(['r']) },
  { host: /(^|\.)(x|twitter)\.com$/, params: new Set(['s', 't']) },
];

function isTracking(param: string, host: string): boolean {
  const name = param.toLowerCase();
  if (name.startsWith('utm_') || TRACKING_PARAMS.has(name)) return true;
  return HOST_SPECIFIC_PARAMS.some((rule) => rule.host.test(host) && rule.params.has(name));
}

function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function canonicalizeUrl(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (url === null) return null;

  url.hash = '';
  for (const param of [...url.searchParams.keys()]) {
    if (isTracking(param, url.hostname)) url.searchParams.delete(param);
  }
  return url.toString();
}
