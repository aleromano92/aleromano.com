import { afterEach, describe, expect, it, vi } from 'vitest';
import { trace, type Span } from '@opentelemetry/api';
import { nameRequestSpanAfterRoute } from './trace-route';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('nameRequestSpanAfterRoute', () => {
  it('names the request span after the route, so every post shares one name', () => {
    const span = { setAttribute: vi.fn(), updateName: vi.fn() };
    vi.spyOn(trace, 'getActiveSpan').mockReturnValue(span as unknown as Span);

    nameRequestSpanAfterRoute('GET', '/posts/[...slug]');

    expect(span.setAttribute).toHaveBeenCalledWith('http.route', '/posts/[...slug]');
    expect(span.updateName).toHaveBeenCalledWith('GET /posts/[...slug]');
  });

  it('does nothing when the request is not traced', () => {
    vi.spyOn(trace, 'getActiveSpan').mockReturnValue(undefined);

    expect(() => nameRequestSpanAfterRoute('GET', '/')).not.toThrow();
  });
});
