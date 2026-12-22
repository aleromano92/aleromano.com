import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';

const { mockSendMail, mockCreateTransport, mockCreateTestAccount, mockGetTestMessageUrl } = vi.hoisted(() => {
  const sendMail = vi.fn();
  return {
    mockSendMail: sendMail,
    mockCreateTransport: vi.fn(() => ({ sendMail })),
    mockCreateTestAccount: vi.fn(),
    mockGetTestMessageUrl: vi.fn(),
  };
});

vi.mock('nodemailer', () => ({
  default: {
    createTransport: mockCreateTransport,
    createTestAccount: mockCreateTestAccount,
    getTestMessageUrl: mockGetTestMessageUrl,
  },
}));

import { POST } from './contact';
import { apiContext } from '../../test/api-context';

const ORIGINAL_ENV = { ...process.env };
const ALLOWED_STATUSES = new Set([200, 400, 413, 500]);

function call(body: string, contentType = 'application/json') {
  const request = new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  });
  return POST(apiContext({ request }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSendMail.mockResolvedValue({ messageId: '<id>' });
  mockCreateTestAccount.mockResolvedValue({ user: 'u', pass: 'p' });
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_USER = 'sender@example.com';
  process.env.SMTP_PASS = 'app-password';
  process.env.ALE_PERSONAL_EMAIL = 'ale@example.com';
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('POST /api/contact fuzzing', () => {
  it('always returns a Response with an allowed status for arbitrary JSON payloads', async () => {
    await fc.assert(
      fc.asyncProperty(fc.jsonValue(), async (payload) => {
        const res = await call(JSON.stringify(payload));
        expect(res).toBeInstanceOf(Response);
        expect(ALLOWED_STATUSES.has(res.status)).toBe(true);
      })
    );
  });

  it('never throws on arbitrary (often non-JSON) raw bodies', async () => {
    await fc.assert(
      fc.asyncProperty(fc.string(), async (raw) => {
        const res = await call(raw);
        expect(res).toBeInstanceOf(Response);
        expect(ALLOWED_STATUSES.has(res.status)).toBe(true);
      })
    );
  });

  it('only sends mail when it answers 200 (no mail for rejected input)', async () => {
    await fc.assert(
      fc.asyncProperty(fc.jsonValue(), async (payload) => {
        mockSendMail.mockClear();
        const res = await call(JSON.stringify(payload));
        if (res.status !== 200) {
          expect(mockSendMail).not.toHaveBeenCalled();
        }
      })
    );
  });

  it('never accepts a payload lacking a genuine Form Token (anti-bot residue)', async () => {
    await fc.assert(
      fc.asyncProperty(fc.jsonValue(), async (payload) => {
        mockSendMail.mockClear();
        const res = await call(JSON.stringify(payload));
        expect(res.status).not.toBe(200);
        expect(mockSendMail).not.toHaveBeenCalled();
      })
    );
  });
});
