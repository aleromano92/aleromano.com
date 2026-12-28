import type { APIRoute } from 'astro';
import nodemailer, { type SendMailOptions, type Transporter, type TransportOptions } from 'nodemailer';
import { verifyToken } from '../../utils/contact-token';
import { isPlausibleEmail, domainAcceptsMail } from '../../utils/email-validation';

const HTTP_OK = 200;
const HTTP_BAD_REQUEST = 400;
const HTTP_INTERNAL_SERVER_ERROR = 500;

interface ApiResponseData {
  success: boolean;
  message: string;
  code?: string;
  data?: unknown;
}

const TRIPWIRE_MESSAGE = 'Invalid submission.';

function createJsonResponse(responseData: ApiResponseData, status: number): Response {
  return new Response(JSON.stringify(responseData), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

const VALID_CONTACT_REASONS = ["consultancy", "mentoring", "job", "blogpost", "general"];

const MAX_PAYLOAD_BYTES = 10 * 1024;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 5_000;
const MAX_BLOG_POST_TITLE_LENGTH = 200;

interface MailTransportConfig {
  transportOptions: TransportOptions;
  isEthereal: boolean;
}

interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
}

const DEFAULT_SUBMISSION_PORT = '587';
const IMPLICIT_TLS_PORT = 465;
const SMTP_CONNECTION_TIMEOUT_MS = 5_000;
const SMTP_GREETING_TIMEOUT_MS = 5_000;
const SMTP_SOCKET_TIMEOUT_MS = 10_000;

function readSmtpEnvironment() {
  return {
    host: import.meta.env.SMTP_HOST || process.env.SMTP_HOST,
    port: import.meta.env.SMTP_PORT || process.env.SMTP_PORT || DEFAULT_SUBMISSION_PORT,
    user: import.meta.env.SMTP_USER || process.env.SMTP_USER,
    pass: import.meta.env.SMTP_PASS || process.env.SMTP_PASS,
  };
}

function submissionTransport({ host, port, user, pass }: SmtpSettings): TransportOptions {
  return {
    host,
    port,
    secure: port === IMPLICIT_TLS_PORT,
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
  } as TransportOptions;
}

async function etherealTransport(): Promise<TransportOptions> {
  console.warn(
    'No SMTP settings: falling back to an Ethereal test account. Mail sent this way is NOT delivered; it goes to a test inbox on Ethereal.'
  );
  const testAccount = await nodemailer.createTestAccount();
  console.log(`Ethereal fallback: test account created. User: ${testAccount.user}, Pass: ${testAccount.pass}.`);
  return {
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  } as TransportOptions;
}

async function getMailTransportConfig(): Promise<MailTransportConfig | undefined> {
  const { host, port, user, pass } = readSmtpEnvironment();
  if (host && user && pass) {
    return { transportOptions: submissionTransport({ host, port: parseInt(port, 10), user, pass }), isEthereal: false };
  }
  if (host || user || pass) return undefined;
  return { transportOptions: await etherealTransport(), isEthereal: true };
}

function failureCode(failure: unknown): string {
  const code = (failure as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : 'unknown';
}

async function deliver(transporter: Transporter, mail: SendMailOptions) {
  try {
    return await transporter.sendMail(mail);
  } catch (firstFailure) {
    console.warn(`Contact mail: first delivery attempt failed (${failureCode(firstFailure)}), retrying once.`);
    return transporter.sendMail(mail);
  }
}

function badRequest(message: string, code?: string): Response {
  return createJsonResponse({ success: false, message, ...(code && { code }) }, HTTP_BAD_REQUEST);
}

interface ContactSubmission {
  reason: string;
  name: string;
  email: string;
  message: string;
  blogPostTitle?: string;
}

function checkRequestHeaders(request: Request): Response | null {
  if (request.headers.get("Content-Type") !== "application/json") {
    return badRequest("Invalid content type, expected application/json.");
  }

  const contentLength = request.headers.get("Content-Length");
  if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_BYTES) {
    return createJsonResponse({ success: false, message: "Payload too large." }, 413);
  }
  return null;
}

async function readJsonObject(request: Request): Promise<Record<string, unknown> | Response> {
  const bodyText = await request.text();
  if (Buffer.byteLength(bodyText, 'utf8') > MAX_PAYLOAD_BYTES) {
    return createJsonResponse({ success: false, message: "Payload too large." }, 413);
  }

  let data: unknown;
  try {
    data = JSON.parse(bodyText);
  } catch {
    return badRequest("Invalid JSON.");
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return badRequest("Invalid JSON.");
  }
  return data as Record<string, unknown>;
}

function checkTripwires({ website, token }: Record<string, unknown>): Response | null {
  if (typeof website !== 'string' || website !== '') {
    console.warn('Contact tripwire: honeypot', { present: website !== undefined });
    return badRequest(TRIPWIRE_MESSAGE);
  }

  const tokenResult = verifyToken(typeof token === 'string' ? token : '');
  if (!tokenResult.valid) {
    console.warn('Contact tripwire: token', { reason: tokenResult.reason });
    return badRequest(TRIPWIRE_MESSAGE, 'invalid-token');
  }
  return null;
}

function validateFields(data: Record<string, unknown>): ContactSubmission | Response {
  const { reason, name, email, message, blogPostTitle } = data;

  if (typeof reason !== 'string' || !reason) {
    return badRequest("Contact reason is required.");
  }

  if (!VALID_CONTACT_REASONS.includes(reason)) {
    return badRequest("Invalid contact reason provided.");
  }

  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return badRequest("Invalid field types.");
  }

  const missingFields = Object.entries({ name, email, message })
    .filter(([, value]) => !value)
    .map(([field]) => field);
  if (missingFields.length > 0) {
    return badRequest(`Missing required fields: ${missingFields.join(', ')}.`);
  }

  if (name.length > MAX_NAME_LENGTH || email.length > MAX_EMAIL_LENGTH || message.length > MAX_MESSAGE_LENGTH) {
    return badRequest("One or more fields exceed the maximum allowed length.");
  }

  if (blogPostTitle !== undefined && (typeof blogPostTitle !== 'string' || blogPostTitle.length > MAX_BLOG_POST_TITLE_LENGTH)) {
    return badRequest("Blog post title is invalid or exceeds the maximum allowed length.");
  }

  return { reason, name, email, message, blogPostTitle };
}

async function checkEmailAddress(email: string): Promise<Response | null> {
  if (!isPlausibleEmail(email)) {
    return badRequest("That email address doesn't look right. Please double-check it.", 'email-syntax');
  }

  if (!(await domainAcceptsMail(email))) {
    return badRequest("The domain of that email address doesn't seem to receive mail. Is it spelled correctly?", 'email-domain');
  }
  return null;
}

function buildMailOptions({ reason, name, email, message, blogPostTitle }: ContactSubmission, recipient: string) {
  return {
    from: { name: `${name} via aleromano.com`, address: recipient },
    to: recipient,
    replyTo: email,
    subject: `Contact Form: ${reason}${blogPostTitle ? ` - ${blogPostTitle}` : ''}`,
    text: `You have a new contact form submission:\n\nName: ${name}\nEmail: ${email}\nReason: ${reason}${blogPostTitle ? `\nBlog Post Title: ${blogPostTitle}` : ''}\nMessage:\n${message}`,
    html: `<p>You have a new contact form submission:</p>
           <ul>
             <li><strong>Name:</strong> ${name}</li>
             <li><strong>Email:</strong> ${email}</li>
             <li><strong>Reason:</strong> ${reason}</li>
             ${blogPostTitle ? `<li><strong>Blog Post Title:</strong> ${blogPostTitle}</li>` : ''}
           </ul>
           <p><strong>Message:</strong></p>
           <p>${message.replace(/\n/g, '<br>')}</p>`,
  };
}

async function sendContactEmail(submission: ContactSubmission): Promise<Response | null> {
  const PERSONAL_EMAIL = import.meta.env.ALE_PERSONAL_EMAIL || process.env.ALE_PERSONAL_EMAIL;
  if (!PERSONAL_EMAIL) {
    console.error("ALE_PERSONAL_EMAIL environment variable is not set through import.meta.env or process.env.");
    return createJsonResponse({ success: false, message: "Server configuration error (email recipient not set). Please try again later." }, HTTP_INTERNAL_SERVER_ERROR);
  }

  const transport = await getMailTransportConfig();
  if (!transport) {
    console.error("SMTP_HOST, SMTP_USER and SMTP_PASS must be set together; refusing to send through a test account.");
    return createJsonResponse({ success: false, message: "Server configuration error (mail transport not set). Please try again later." }, HTTP_INTERNAL_SERVER_ERROR);
  }
  const { transportOptions, isEthereal } = transport;
  const transporter = nodemailer.createTransport(transportOptions);

  try {
    const info = await deliver(transporter, buildMailOptions(submission, PERSONAL_EMAIL));
    console.log('Message sent: %s', info.messageId);
    if (isEthereal) {
      console.log('Preview URL (Ethereal): %s', nodemailer.getTestMessageUrl(info));
    }
  } catch (emailError) {
    console.error("Error sending email:", emailError);
    return createJsonResponse({ success: false, message: "Failed to send message. Please try again later." }, HTTP_INTERNAL_SERVER_ERROR);
  }
  return null;
}

export const POST: APIRoute = async ({ request }) => {
  const headerError = checkRequestHeaders(request);
  if (headerError) return headerError;

  try {
    const data = await readJsonObject(request);
    if (data instanceof Response) return data;

    const tripwire = checkTripwires(data);
    if (tripwire) return tripwire;

    const submission = validateFields(data);
    if (submission instanceof Response) return submission;

    const addressError = await checkEmailAddress(submission.email);
    if (addressError) return addressError;

    const sendError = await sendContactEmail(submission);
    if (sendError) return sendError;

    return createJsonResponse({ success: true, message: "Your message has been received. Thank you!" }, HTTP_OK);

  } catch (error) {
    console.error("Error processing contact form:", error);
    return createJsonResponse({ success: false, message: "An unexpected error occurred. Please try again later." }, HTTP_INTERNAL_SERVER_ERROR);
  }
};
