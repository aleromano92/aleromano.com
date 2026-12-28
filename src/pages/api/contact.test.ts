import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

const { mockResolveMx } = vi.hoisted(() => ({ mockResolveMx: vi.fn() }));
vi.mock('node:dns/promises', () => ({ resolveMx: mockResolveMx }));

import { POST } from './contact';
import { apiContext } from '../../test/api-context';
import { issueToken } from '../../utils/contact-token';
import { TOKEN_MIN_AGE_MS } from '../../utils/contact-token-policy';

const RECIPIENT = 'ale@example.com';
const SMTP_USER = 'sender@example.com';
const SMTP_PASS = 'app-password';

function matureToken(): string {
  return issueToken(Date.now() - TOKEN_MIN_AGE_MS);
}

function makeRequest(body: unknown, headers: Record<string, string> = {}): Request {
  const withToken =
    body !== null && typeof body === 'object' && !('token' in body) ? { token: matureToken(), ...body } : body;
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof withToken === 'string' ? withToken : JSON.stringify(withToken),
  });
}

function call(request: Request) {
  return POST(apiContext({ request }));
}

const validPayload = {
  reason: 'general',
  name: 'Jane Doe',
  email: 'jane@external.com',
  message: 'Hello there\nsecond line',
  website: '',
};

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  vi.clearAllMocks();
  mockSendMail.mockResolvedValue({ messageId: '<test-message-id>' });
  mockCreateTestAccount.mockResolvedValue({ user: 'ethereal-user', pass: 'ethereal-pass' });
  mockGetTestMessageUrl.mockReturnValue('https://ethereal.email/message/preview');
  mockResolveMx.mockResolvedValue([{ exchange: 'mx.external.com', priority: 10 }]);
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_USER = SMTP_USER;
  process.env.SMTP_PASS = SMTP_PASS;
  process.env.ALE_PERSONAL_EMAIL = RECIPIENT;
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('POST /api/contact', () => {
  describe('email sending (authenticated SMTP submission)', () => {
    it('submits the email with credentials over mandatory STARTTLS and returns 200', async () => {
      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.success).toBe(true);

      expect(mockCreateTestAccount).not.toHaveBeenCalled();
      expect(mockCreateTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          requireTLS: true,
          auth: { user: SMTP_USER, pass: SMTP_PASS },
        })
      );
      expect(mockSendMail).toHaveBeenCalledTimes(1);
    });

    it('bounds how long a hanging SMTP server can hold the request', async () => {
      await call(makeRequest(validPayload));

      const [options] = mockCreateTransport.mock.calls[0] as unknown as [Record<string, number>];
      expect(options.connectionTimeout + options.greetingTimeout + options.socketTimeout).toBeLessThanOrEqual(20_000);
    });

    it('uses implicit TLS when configured for port 465', async () => {
      process.env.SMTP_PORT = '465';

      await call(makeRequest(validPayload));

      expect(mockCreateTransport).toHaveBeenCalledWith(expect.objectContaining({ port: 465, secure: true }));
    });

    it('defaults to the submission port when none is configured', async () => {
      delete process.env.SMTP_PORT;

      await call(makeRequest(validPayload));

      expect(mockCreateTransport).toHaveBeenCalledWith(expect.objectContaining({ port: 587, secure: false }));
    });

    it('builds mail options with recipient, reply-to and subject from the submission', async () => {
      await call(makeRequest(validPayload));

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.to).toBe(RECIPIENT);
      expect(mailOptions.replyTo).toBe(validPayload.email);
      expect(mailOptions.from).toEqual({ name: `${validPayload.name} via aleromano.com`, address: RECIPIENT });
      expect(mailOptions.subject).toBe('Contact Form: general');
      expect(mailOptions.text).toContain(validPayload.message);
      expect(mailOptions.html).toContain('Hello there<br>second line');
    });

    it.each(['Jane "JD" Doe', 'Jane <jane@evil.com>', 'Doe, Jane (Acme'])(
      'sends from the site with the name %s kept as the display name',
      async (name) => {
        await call(makeRequest({ ...validPayload, name }));

        const { default: realNodemailer } = await vi.importActual<typeof import('nodemailer')>('nodemailer');
        const info = await realNodemailer.createTransport({ jsonTransport: true }).sendMail(mockSendMail.mock.calls[0][0]);
        const sent = JSON.parse(info.message as unknown as string);

        expect(info.envelope).toEqual({ from: RECIPIENT, to: [RECIPIENT] });
        expect(sent.from).toEqual({ name: `${name} via aleromano.com`, address: RECIPIENT });
      }
    );

    it('includes the blog post title in the subject when provided', async () => {
      await call(makeRequest({ ...validPayload, reason: 'blogpost', blogPostTitle: 'My Post' }));

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.subject).toBe('Contact Form: blogpost - My Post');
    });

    it('retries once and succeeds when only the first delivery attempt fails', async () => {
      mockSendMail.mockRejectedValueOnce(Object.assign(new Error('Connection timeout'), { code: 'ETIMEDOUT' }));

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(200);
      expect(mockSendMail).toHaveBeenCalledTimes(2);
      expect(mockSendMail.mock.calls[1][0]).toEqual(mockSendMail.mock.calls[0][0]);
    });

    it('returns 500 after two failed attempts and does not leak the error', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP connection refused'));

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(500);
      expect(mockSendMail).toHaveBeenCalledTimes(2);
      const json = await response.json();
      expect(json.success).toBe(false);
      expect(json.message).toBe('Failed to send message. Please try again later.');
    });
  });

  describe('Ethereal fallback path', () => {
    it('creates a test account and uses Ethereal when no SMTP setting is present', async () => {
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_PORT;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(200);
      expect(mockCreateTestAccount).toHaveBeenCalledTimes(1);
      expect(mockCreateTransport).toHaveBeenCalledWith(
        expect.objectContaining({ host: 'smtp.ethereal.email', port: 587 })
      );
      expect(mockGetTestMessageUrl).toHaveBeenCalledTimes(1);
    });
  });

  describe('configuration errors', () => {
    it.each([
      ['the password', 'SMTP_PASS'],
      ['the user', 'SMTP_USER'],
      ['the host', 'SMTP_HOST'],
    ])('returns 500 instead of using a test account when only %s is missing', async (_label, variable) => {
      delete process.env[variable];

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(500);
      const json = await response.json();
      expect(json.success).toBe(false);
      expect(json.message).toContain('Server configuration error');
      expect(mockCreateTestAccount).not.toHaveBeenCalled();
      expect(mockCreateTransport).not.toHaveBeenCalled();
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('returns 500 without sending when the recipient env var is missing', async () => {
      delete process.env.ALE_PERSONAL_EMAIL;

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(500);
      const json = await response.json();
      expect(json.message).toContain('Server configuration error');
      expect(mockSendMail).not.toHaveBeenCalled();
    });
  });

  describe('request validation (no email is sent)', () => {
    it('rejects a non-JSON content type with 400', async () => {
      const response = await call(makeRequest(validPayload, { 'Content-Type': 'text/plain' }));

      expect(response.status).toBe(400);
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects an unknown contact reason with 400', async () => {
      const response = await call(makeRequest({ ...validPayload, reason: 'spam' }));

      expect(response.status).toBe(400);
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects a submission missing required fields with 400 listing them', async () => {
      const response = await call(makeRequest({ reason: 'general', name: '', email: '', message: '', website: '' }));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.message).toContain('name');
      expect(json.message).toContain('email');
      expect(json.message).toContain('message');
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects invalid JSON with 400', async () => {
      const response = await call(makeRequest('{ not valid json', {}));

      expect(response.status).toBe(400);
      expect(mockSendMail).not.toHaveBeenCalled();
    });
  });

  describe('bot tripwires (generic 400, no email is sent)', () => {
    const TRIPWIRE_MESSAGE = 'Invalid submission.';

    it('rejects when the honeypot field is missing entirely (direct API scripts)', async () => {
      const { website: _website, ...withoutHoneypot } = validPayload;
      const response = await call(makeRequest(withoutHoneypot));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.message).toBe(TRIPWIRE_MESSAGE);
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects when the honeypot field is filled (form-filler bots)', async () => {
      const response = await call(makeRequest({ ...validPayload, website: 'https://spam.example' }));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.message).toBe(TRIPWIRE_MESSAGE);
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects a missing token with the invalid-token code so the client can retry', async () => {
      const response = await call(makeRequest({ ...validPayload, token: undefined }));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.message).toBe(TRIPWIRE_MESSAGE);
      expect(json.code).toBe('invalid-token');
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects a forged token', async () => {
      const response = await call(makeRequest({ ...validPayload, token: '1700000000000.' + 'a'.repeat(64) }));

      expect(response.status).toBe(400);
      expect((await response.json()).code).toBe('invalid-token');
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects a token submitted faster than a human could type a message', async () => {
      const response = await call(makeRequest({ ...validPayload, token: issueToken(Date.now()) }));

      expect(response.status).toBe(400);
      expect((await response.json()).code).toBe('invalid-token');
      expect(mockSendMail).not.toHaveBeenCalled();
    });
  });

  describe('email plausibility (specific feedback, no email is sent)', () => {
    it('rejects a syntactically broken email with the email-syntax code', async () => {
      const response = await call(makeRequest({ ...validPayload, email: 'jane@gmailcom' }));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.code).toBe('email-syntax');
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('rejects an email whose domain does not exist with the email-domain code', async () => {
      mockResolveMx.mockRejectedValue(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' }));

      const response = await call(makeRequest({ ...validPayload, email: 'jane@gmali.com' }));

      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.code).toBe('email-domain');
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('accepts the submission when DNS fails for uncertain reasons (fail open)', async () => {
      mockResolveMx.mockRejectedValue(Object.assign(new Error('SERVFAIL'), { code: 'SERVFAIL' }));

      const response = await call(makeRequest(validPayload));

      expect(response.status).toBe(200);
      expect(mockSendMail).toHaveBeenCalledTimes(1);
    });
  });
});
