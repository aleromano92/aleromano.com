import type { APIContext } from 'astro';

const CONTEXT_FIELDS: Record<keyof APIContext, true> = {
  cache: true,
  callAction: true,
  clientAddress: true,
  cookies: true,
  csp: true,
  currentLocale: true,
  generator: true,
  getActionResult: true,
  isPrerendered: true,
  locals: true,
  logger: true,
  originPathname: true,
  params: true,
  preferredLocale: true,
  preferredLocaleList: true,
  props: true,
  redirect: true,
  request: true,
  rewrite: true,
  routePattern: true,
  session: true,
  site: true,
  url: true,
};

export type SuppliedContext = Partial<APIContext> & Pick<APIContext, 'request'>;

export function apiContext(given: SuppliedContext): APIContext {
  const supplied: Partial<APIContext> = { url: new URL(given.request.url), ...given };
  return new Proxy(supplied, {
    get(target, field, receiver) {
      if (typeof field === 'string' && Object.hasOwn(CONTEXT_FIELDS, field) && !Object.hasOwn(target, field)) {
        throw new Error(`The test context has no '${field}': pass it to apiContext()`);
      }
      return Reflect.get(target, field, receiver);
    },
  }) as APIContext;
}
