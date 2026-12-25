// Bot cevaplarını Azure Speech ile sese çevirir. Gerekenler: AZURE_SPEECH_KEY (secret) ve AZURE_SPEECH_REGION.
const VOICE = 'en-US-BrianMultilingualNeural';
export const MAX_SPEECH_CHARS = 1000;
// Türkçe cümlede İngilizce okunması gereken ifadeler. Uzun olan önce yazılmalı.
// "Intern" bilerek yok: İngilizce okununca ardından gelen "olarak" ile birleşip bozuluyor.
const ENGLISH_TERMS = [
  'IT Infrastructure Solution Design', 'IT Infrastructure', 'Infrastructure',
  'Solution Design', 'Foundational Technologies', 'Working Student', 'Event Coordinator',
  'Computer Organization', 'Introduction to Networks', 'Azure Administrator Associate', 'Microsoft Azure Speech',
  'Algorithm Team', 'Robotics', 'Skyscanner', 'framework', 'startup', 'deadline', 'switch', 'Worker',
  'Cloudflare Workers AI', 'Cloudflare Workers', 'Cloudflare', 'IT Service Desk', 'Service Desk', 'Power Automate',
  'Power ?BI', 'ArcSight Logger', 'Computer Engineering', 'Microsoft Azure', 'Azure', 'Unbound App', 'Unbound',
  'transfer learning', 'predictive maintenance', 'multivariate', 'machine learning', 'open-weight', 'serverless',
  'backend', 'frontend', 'dashboards?', 'Cloud', 'JavaScript', 'TypeScript', 'Python', 'GitHub', 'LinkedIn', 'YouTube',
  'React Native', 'Data Structures', 'Object Oriented Programming', 'competitive programming', 'Brain Tumor Detection',
  'Cloud Feasibility Test', 'Microsoft Learn', 'tech lead', 'gateway', 'junior', 'chill', 'hype', 'Linkin Park', 'Hybrid Theory', 'Meteora', 'Three Days Grace', 'One-X', 'Paramore', 'Brand New Eyes', 'AI/ML', 'AI', 'IT',
];
const TERMS = new RegExp(`(?<![\\p{L}\\d])(${ENGLISH_TERMS.join('|')})(?![\\p{L}\\d])`, 'gu');

const escapeXml = (text) =>
  text.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

/** Ziyaretçi site dilinden farklı bir dilde yazabilir; dili cevabın kendisinden anla. */
export function detectLanguage(text) {
  // Listedeki terimler sayılmaz: "IT" yoksa "it" sanılıp Türkçe cevap İngilizce okunur
  const rest = text.replace(TERMS, ' ');
  const words = rest.toLocaleLowerCase('tr').match(/\p{L}+/gu) ?? [];
  const count = (list) => words.filter((w) => list.includes(w)).length;
  const en = count(['the', 'and', 'a', 'an', 'to', 'of', 'in', 'ın', 'is', 'ıs', 'it', 'ıt', 'my', 'you', 'can', 'at', 'for', 'with', 'am', 'are', 'have', 'yes', 'not', 'ı', 'hi', 'thanks']);
  const tr = count(['ve', 'bir', 'bu', 'da', 'de', 'için', 'ile', 'ben', 'çok', 'ama', 'en', 'daha', 'sen', 'olarak', 'değil', 'var', 'evet', 'selam']);
  // Küçük harfle başlayan ve Türkçe harf içeren kelimeler (özel isimler sayılmaz)
  const turkish = (rest.match(/(?<!\p{L})\p{Ll}\p{L}*/gu) ?? []).filter((w) => /[ışğçöü]/.test(w)).length;
  return en > tr + turkish ? 'en' : 'tr';
}

export function buildSsml(text) {
  const lang = detectLanguage(text) === 'tr' ? 'tr-TR' : 'en-US';
  const inLang = (code, part) => (part ? `<lang xml:lang="${code}">${escapeXml(part)}</lang>` : '');
  const body =
    lang === 'en-US'
      ? inLang(lang, text)
      : text.split(TERMS).map((part, i) => inLang(i % 2 ? 'en-US' : lang, part)).join('');
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}"><voice name="${VOICE}">${body}</voice></speak>`;
}

const hmacKey = (env) =>
  crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`ali-bot-speech|${env.AZURE_SPEECH_KEY}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );

/** Yalnızca botun kendi cevapları okunabilsin diye metni imzalar; ses kotası başka metinlere harcanamaz. */
export async function signSpeech(env, text) {
  if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION || text.length > MAX_SPEECH_CHARS) return undefined;
  const mac = await crypto.subtle.sign('HMAC', await hmacKey(env), new TextEncoder().encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifySpeech(env, body) {
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return null;
  }
  const { text, speech } = input ?? {};
  if (!env.AZURE_SPEECH_KEY || typeof text !== 'string' || !text || text.length > MAX_SPEECH_CHARS) return null;
  if (typeof speech !== 'string' || !/^[0-9a-f]{64}$/.test(speech)) return null;
  const mac = Uint8Array.from(speech.match(/../g), (h) => parseInt(h, 16));
  return (await crypto.subtle.verify('HMAC', await hmacKey(env), mac, new TextEncoder().encode(text))) ? text : null;
}

export async function synthesize(env, text) {
  const res = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'ali-bot',
    },
    body: buildSsml(text),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Azure Speech ${res.status}`);
  return res.arrayBuffer();
}
