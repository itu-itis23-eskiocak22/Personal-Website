import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { VisitorCounter, cleanReply, parseMessages } from '../src/index.js';
import { buildSsml, detectLanguage } from '../src/speech.js';

const SITE = 'https://site.example';

function makeEnv(overrides = {}) {
  const counters = new Map();
  return {
    ALLOWED_ORIGINS: SITE,
    DAILY_LIMIT: '2',
    BURST: { limit: async () => ({ success: true }) },
    VISITORS: {
      idFromName: (name) => name,
      get: (id) => {
        if (!counters.has(id)) {
          const data = new Map();
          counters.set(id, new VisitorCounter({
            storage: {
              get: async (k) => data.get(k),
              put: async (k, v) => data.set(k, v),
              setAlarm: async () => {},
              deleteAll: async () => data.clear(),
            },
          }));
        }
        const counter = counters.get(id);
        return { fetch: (url) => counter.fetch(new Request(url)) };
      },
    },
    AI: { run: async () => ({ choices: [{ message: { content: ' Selam! ' } }] }) },
    ...overrides,
  };
}

const ask = (env, { origin = SITE, ip = '1.2.3.4', url = 'https://bot.example/', body } = {}) =>
  worker.fetch(new Request(url, {
    method: 'POST',
    headers: { Origin: origin, 'CF-Connecting-IP': ip },
    body: body ?? JSON.stringify({ messages: [{ role: 'user', content: 'Selam' }] }),
  }), env);

test('replies to an allowed site', async () => {
  const res = await ask(makeEnv());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { reply: 'Selam!' });
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), SITE);
});

test('rejects other sites, and localhost once deployed', async () => {
  assert.equal((await ask(makeEnv(), { origin: 'https://evil.example' })).status, 403);
  assert.equal((await ask(makeEnv(), { origin: 'http://localhost:8080' })).status, 403);
  assert.equal((await ask(makeEnv(), { origin: 'http://localhost:8080', url: 'http://localhost:8787/' })).status, 200);
});

test('enforces the daily limit per visitor, treating an IPv6 /64 as one', async () => {
  const env = makeEnv();
  await ask(env, { ip: '2001:db8:1:2::1' });
  await ask(env, { ip: '2001:db8:1:2:a:b:c:d' });
  const res = await ask(env, { ip: '2001:db8:1:2::ff' });
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: 'daily_limit' });
  assert.equal((await ask(env, { ip: '5.6.7.8' })).status, 200);
});

test('reports bursts, AI failures and empty replies', async () => {
  assert.equal((await ask(makeEnv({ BURST: { limit: async () => ({ success: false }) } }))).status, 429);
  assert.equal((await ask(makeEnv({ AI: { run: async () => { throw new Error('quota'); } } }))).status, 503);
  assert.equal((await ask(makeEnv({ AI: { run: async () => ({ choices: [] }) } }))).status, 503);
});

test('speaks only replies signed by the bot', async () => {
  const env = makeEnv({ AZURE_SPEECH_KEY: 'test', AZURE_SPEECH_REGION: 'testregion' });
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push([url, init.body]); return new Response('mp3'); };
  try {
    const signed = await (await ask(env)).json();
    const speak = (body, options) => ask(env, { url: 'https://bot.example/speech', body: JSON.stringify(body), ...options });
    const ok = { text: signed.reply, speech: signed.speech };
    const res = await speak(ok);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Content-Type'), 'audio/mpeg');
    assert.match(calls[0][0], /^https:\/\/testregion\.tts\.speech\.microsoft\.com\//);
    assert.equal((await speak({ ...ok, text: 'Başka metin' })).status, 400);
    assert.equal((await speak({ text: 'Selam!' })).status, 400);
    assert.equal((await speak(ok, { origin: 'https://evil.example' })).status, 403);
    assert.equal(calls.length, 1);
    assert.equal((await speak(ok)).status, 200);
    assert.equal((await speak(ok)).status, 429);
    globalThis.fetch = async () => new Response('', { status: 429 });
    assert.equal((await speak(ok, { ip: '9.9.9.9' })).status, 503);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('marks language and English terms for speech', () => {
  assert.equal(detectLanguage('I study at ITU and it is great.'), 'en');
  assert.equal(detectLanguage("I work in IT with Prof. İlkay Öksüz at Mercedes-Benz Türk."), 'en');
  assert.equal(detectLanguage("Siemens'te IT Service Desk, Mercedes'te IT altyapısı."), 'tr');
  assert.equal(detectLanguage("Prof. İlkay Öksüz ile çalışıyorum."), 'tr');
  const ssml = buildSsml('Cloud & <b> için backend yazdım, italik değil.');
  assert.match(ssml, /<lang xml:lang="en-US">Cloud<\/lang>/);
  assert.match(ssml, /<lang xml:lang="en-US">backend<\/lang>/);
  const job = buildSsml("Ali şu an Mercedes-Benz Türk'te IT Infrastructure Solution Design Intern olarak çalışıyor.");
  assert.match(job, /<lang xml:lang="en-US">IT Infrastructure Solution Design<\/lang>/);
  assert.match(ssml, /&amp; &lt;b&gt;/);
  assert.equal(ssml.match(/en-US">/g).length, 2);
});

test('cleans replies', () => {
  assert.equal(cleanReply('Selam *Meteora* ve **Teo**.\nTamam \u0000'), 'Selam Meteora ve Teo.\nTamam');
});

test('validates messages', () => {
  const parse = (messages) => parseMessages(JSON.stringify({ messages }));
  const u = (content = 'a') => ({ role: 'user', content });
  const a = { role: 'assistant', content: 'b' };
  assert.equal(parseMessages('not json'), null);
  assert.equal(parseMessages('null'), null);
  assert.equal(parse([]), null);
  assert.equal(parse([{ role: 'system', content: 'x' }]), null);
  assert.equal(parse([u('x'.repeat(501))]), null);
  assert.equal(parse([u(), a]), null);
  assert.equal(parse([u(), a, u()]).length, 3);
  assert.equal(parse([u(), a, u(), a, u(), a, u(), a, u(), a, u()]).length, 9);
});
