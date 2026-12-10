import { describe, it, expect } from 'vitest';
import { apiContext } from './api-context';

const request = new Request('http://localhost/api/thing?x=1');

describe('apiContext', () => {
  it('serves the request and derives the URL from it, as Astro does', () => {
    const context = apiContext({ request });
    expect(context.request).toBe(request);
    expect(context.url.href).toBe('http://localhost/api/thing?x=1');
  });

  it('serves any field the test supplies', () => {
    const context = apiContext({ request, clientAddress: '203.0.113.7', locals: { user: 'a' } });
    expect(context.clientAddress).toBe('203.0.113.7');
    expect(context.locals).toEqual({ user: 'a' });
  });

  it('fails loudly when the code under test reads a field the test did not supply', () => {
    const context = apiContext({ request });
    expect(() => context.cookies).toThrow("The test context has no 'cookies': pass it to apiContext()");
    expect(() => context.clientAddress).toThrow(/no 'clientAddress'/);
  });

  it('lets destructuring read only what it names', () => {
    const { request: given } = apiContext({ request });
    expect(given).toBe(request);
  });

  it('stays quiet for non-context probes such as thenable checks', async () => {
    const context = apiContext({ request });
    expect((context as unknown as { then?: unknown }).then).toBeUndefined();
    await expect(Promise.resolve(context)).resolves.toBe(context);
  });
});
