import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { VisitorCounter, cleanReply, parseMessages } from '../src/index.js';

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
