import { describe, it, expect } from 'vitest';
import { GET } from './contact-token';
import { apiContext } from '../../test/api-context';
import { verifyToken } from '../../utils/contact-token';
import { TOKEN_MIN_AGE_MS } from '../../utils/contact-token-policy';

function call() {
  const request = new Request('http://localhost/api/contact-token');
  return GET(apiContext({ request }));
}

describe('GET /api/contact-token', () => {
  it('returns a token that the verifier accepts once the minimum age has passed', async () => {
    const response = await call();

    expect(response.status).toBe(200);
    const { token } = await response.json();
    expect(verifyToken(token, Date.now() + TOKEN_MIN_AGE_MS)).toEqual({ valid: true });
  });

  it('forbids caching, which would serve expired tokens', async () => {
    const response = await call();

    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
});
