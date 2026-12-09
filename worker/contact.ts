// POST /api/contact: contact and booking form, called from worker/index.ts.
// Validates, drops honeypot submissions, rate-limits per IP when a KV namespace is bound,
// then sends the message through Resend to the booking@ or info@ inbox.
//
// Environment (Cloudflare > Workers & Pages > junks-media > Settings > Variables and secrets):
//   RESEND_API_KEY  secret   Resend API key
//   CONTACT_FROM    text     Sender on a domain verified in Resend, e.g. "Junks Media website <web@your-domain>"
//   BOOKING_TO      text     Inbox for booking enquiries
//   INFO_TO         text     Inbox for everything else
//   RATE_LIMIT      KV       KV namespace binding for rate limiting (set in wrangler.jsonc; optional)

export interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}
export interface ContactEnv {
  RESEND_API_KEY?: string;
  CONTACT_FROM?: string;
  BOOKING_TO?: string;
  INFO_TO?: string;
  RATE_LIMIT?: KV;
}

const MAX_PER_WINDOW = 5;
const WINDOW_SECONDS = 600;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const handleContact = async (request: Request, env: ContactEnv): Promise<Response> => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });

  // Same-origin only.
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json(403, { ok: false, error: 'forbidden' });

  let data: Record<string, unknown>;
  try {
    const type = request.headers.get('content-type') ?? '';
    data = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return json(400, { ok: false, error: 'invalid' });
  }

  // Honeypot filled: pretend success so bots learn nothing.
  if (clean(data.website, 200)) return json(200, { ok: true });

  const name = clean(data.name, 120);
  const email = clean(data.email, 200);
  const message = clean(data.message, 5000);
  const topic = data.topic === 'booking' ? 'booking' : 'general';
  if (!name || !EMAIL_RE.test(email) || !message) return json(400, { ok: false, error: 'invalid' });

  if (env.RATE_LIMIT) {
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const key = `contact:${ip}`;
    const count = Number((await env.RATE_LIMIT.get(key)) ?? 0);
    if (count >= MAX_PER_WINDOW) return json(429, { ok: false, error: 'rate_limited' });
    await env.RATE_LIMIT.put(key, String(count + 1), { expirationTtl: WINDOW_SECONDS });
  }

  const to = topic === 'booking' ? env.BOOKING_TO || env.INFO_TO : env.INFO_TO || env.BOOKING_TO;
  if (!env.RESEND_API_KEY || !env.CONTACT_FROM || !to) {
    console.error('contact: missing RESEND_API_KEY, CONTACT_FROM or BOOKING_TO/INFO_TO');
    return json(500, { ok: false, error: 'not_configured' });
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [to],
      reply_to: email,
      subject: `${topic === 'booking' ? 'Booking enquiry' : 'Website message'} from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
    }),
  });
  if (!res.ok) {
    console.error('contact: Resend returned', res.status, await res.text());
    return json(502, { ok: false, error: 'send_failed' });
  }
  return json(200, { ok: true });
};
