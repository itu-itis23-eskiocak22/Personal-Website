import { PERSONA } from './persona.js';
import { signSpeech, synthesize, verifySpeech } from './speech.js';

const MODEL = '@cf/google/gemma-4-26b-a4b-it';
// Model uzun talimattaki dil ve hitap kurallarını atlayabiliyor; bu hatırlatma son mesajın hemen ardından gider.
const REPLY_REMINDER =
  "Write your reply in the same language as the visitor's last message above: English message, English reply; Turkish message, Turkish reply. This includes refusals. If that message calls you something friendly like kanka, kral, reis, hocam or bro, you must use the same word back once; otherwise use no such word.";
const MAX_BODY = 16_000;
const MAX_HISTORY = 9; // tek sayı: geçmiş her zaman ziyaretçi mesajıyla başlar
const MAX_USER_CHARS = 500;
const MAX_BOT_CHARS = 1500;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!isAllowed(origin, request.url, env)) return json({ error: 'forbidden' }, 403);

    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);

    if (new URL(request.url).pathname === '/speech') return speak(request, env, cors);

    const messages = parseMessages(await request.text());
    if (!messages) return json({ error: 'bad_request' }, 400, cors);

    const visitor = await visitorKey(request);
    const { success } = await env.BURST.limit({ key: visitor });
    if (!success) return json({ error: 'slow_down' }, 429, cors);

    if (!(await underDailyLimit(env, visitor))) return json({ error: 'daily_limit' }, 429, cors);

    try {
      const result = await env.AI.run(MODEL, {
        messages: [
          { role: 'system', content: PERSONA },
          ...messages,
          { role: 'system', content: REPLY_REMINDER },
        ],
        chat_template_kwargs: { enable_thinking: false },
        max_tokens: 900,
        temperature: 0.5,
      });
      const reply = cleanReply(result?.choices?.[0]?.message?.content ?? result?.response ?? '');
      if (!reply) throw new Error('empty reply');
      return json({ reply, speech: await signSpeech(env, reply) }, 200, cors);
    } catch (err) {
      // Günlük ücretsiz kota dolduğunda da buraya düşer.
      console.error('AI error:', err?.message);
      return json({ error: 'unavailable' }, 503, cors);
    }
  },
};

/** Botun imzaladığı bir cevabı mp3 olarak döndürür. */
async function speak(request, env, cors) {
  const text = await verifySpeech(env, await request.text());
  if (!text) return json({ error: 'bad_request' }, 400, cors);

  // Sohbetten ayrı sayılır; aynı cevabı tekrar tekrar okutup kotayı bitirmeyi önler.
  const visitor = `speech|${await visitorKey(request)}`;
  const { success } = await env.BURST.limit({ key: visitor });
  if (!success) return json({ error: 'slow_down' }, 429, cors);
  if (!(await underDailyLimit(env, visitor))) return json({ error: 'daily_limit' }, 429, cors);

  try {
    const audio = await synthesize(env, text);
    return new Response(audio, { headers: { ...cors, 'Content-Type': 'audio/mpeg' } });
  } catch (err) {
    console.error('Speech error:', err?.message);
    return json({ error: 'unavailable' }, 503, cors);
  }
}

async function underDailyLimit(env, key) {
  const counter = env.VISITORS.get(env.VISITORS.idFromName(key));
  const res = await counter.fetch(`https://counter/?limit=${Number(env.DAILY_LIMIT) || 20}`);
  return (await res.json()).allowed;
}

/** Bir ziyaretçinin günlük mesaj sayısını tutar ve ertesi gün kendini siler. */
export class VisitorCounter {
  constructor(ctx) {
    this.storage = ctx.storage;
  }

  async fetch(request) {
    const limit = Number(new URL(request.url).searchParams.get('limit'));
    const count = (await this.storage.get('count')) ?? 0;
    if (count >= limit) return Response.json({ allowed: false });
    if (count === 0) await this.storage.setAlarm(Date.now() + 24 * 60 * 60 * 1000);
    await this.storage.put('count', count + 1);
    return Response.json({ allowed: true });
  }

  async alarm() {
    await this.storage.deleteAll();
  }
}

/** Kontrol karakterlerini ve Markdown vurgularını atar; sohbet kutusu düz metin gösterir. */
export function cleanReply(text) {
  return text
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .replace(/\*+([^*\n]+)\*+/g, '$1')
    .trim();
}

function isAllowed(origin, requestUrl, env) {
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  if (allowed.includes(origin)) return true;
  // Yerel siteye yalnızca Worker da yerelde çalışırken izin ver.
  const isLocal = (url) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url);
  return isLocal(requestUrl) && isLocal(origin);
}

export function parseMessages(body) {
  if (body.length > MAX_BODY) return null;
  let input;
  try {
    input = JSON.parse(body)?.messages;
  } catch {
    return null;
  }
  if (!Array.isArray(input) || input.length === 0) return null;

  const messages = [];
  for (const [i, m] of input.slice(-MAX_HISTORY).entries()) {
    const role = i % 2 === 0 ? 'user' : 'assistant';
    if (m?.role !== role || typeof m.content !== 'string') return null;
    const content = m.content.trim();
    if (!content) return null;
    if (role === 'user' && content.length > MAX_USER_CHARS) return null;
    messages.push({ role, content: content.slice(0, MAX_BOT_CHARS) });
  }
  return messages.at(-1).role === 'user' ? messages : null;
}

/** IP'yi saklamamak için günlük bir özet kullan. IPv6'da /64 ağı tek ziyaretçi sayılır. */
async function visitorKey(request) {
  let ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  if (ip.includes(':')) {
    const [head, tail = ''] = ip.split('::');
    const left = head ? head.split(':') : [];
    const right = tail ? tail.split(':') : [];
    const zeros = ip.includes('::') ? Array(Math.max(0, 8 - left.length - right.length)).fill('0') : [];
    ip = [...left, ...zeros, ...right].slice(0, 4).join(':');
  }
  const day = new Date().toISOString().slice(0, 10);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${ip}`));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function json(data, status, headers = {}) {
  return Response.json(data, { status, headers });
}
