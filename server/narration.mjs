import { createHash } from 'node:crypto';
import { localNarrationProvider } from './local-narration.mjs';

const voices = {
  fil: { locale: 'fil-PH', name: 'fil-PH-AngeloNeural' },
  en: { locale: 'en-US', name: 'en-US-GuyNeural' },
};
const escapeXml = text => text.replace(/[<>&"']/g, char => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
})[char]);

export function createNarrationService({ env = process.env, fetchAudio = fetch } = {}) {
  const cache = new Map();
  const pending = new Map();
  let cacheBytes = 0;
  let windowStart = Date.now();
  let generated = 0;
  const region = env.AZURE_SPEECH_REGION?.trim();
  const key = env.AZURE_SPEECH_KEY?.trim();
  const cloud = key && region && /^[a-z0-9]+$/.test(region);
  const local = localNarrationProvider(env);
  const failure = (status, message) => Object.assign(new Error(message), { status });

  return async function synthesize(language, input) {
    const voice = Object.hasOwn(voices, language) ? voices[language] : undefined;
    const text = typeof input === 'string' ? input.trim() : '';
    if (!voice || !text || text.length > 3000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) {
      throw failure(400, 'Choose a narration language and enter valid narration text.');
    }
    const localFallback = !cloud && language === 'fil' ? local : null;
    if (!cloud && !localFallback) {
      throw failure(503, 'Online narration is not configured.');
    }
    const id = createHash('sha256').update(localFallback ? 'piper-tl-PH' : voice.name).update('\0').update(text).digest('hex');
    if (cache.has(id)) {
      const audio = cache.get(id);
      cache.delete(id);
      cache.set(id, audio);
      return audio;
    }
    if (pending.has(id)) return pending.get(id);
    const now = Date.now();
    if (now - windowStart >= 60_000) {
      windowStart = now;
      generated = 0;
    }
    if (pending.size >= (localFallback ? 2 : 8) || generated >= 120) throw failure(429, 'Narration is busy. Please try again.');
    generated++;
    const operation = (async () => {
      try {
        const audio = localFallback ? await localFallback(text) : await (async () => {
          const response = await fetchAudio(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(12_000),
          headers: {
            'Ocp-Apim-Subscription-Key': key,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
            'User-Agent': 'StepForger',
          },
          body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${voice.locale}"><voice name="${voice.name}">${escapeXml(text)}</voice></speak>`,
        });
        if (!response.ok || !/^audio\//i.test(response.headers.get('content-type') ?? '')) {
          await response.body?.cancel();
          throw new Error('Invalid synthesis response');
        }
          return Buffer.from(await response.arrayBuffer());
        })();
        if (audio.length < 256 || audio.length > 2_000_000) throw new Error('Invalid audio size');
        while (cacheBytes + audio.length > 24_000_000) {
          const oldest = cache.keys().next().value;
          cacheBytes -= cache.get(oldest).length;
          cache.delete(oldest);
        }
        cache.set(id, audio);
        cacheBytes += audio.length;
        return audio;
      } catch {
        throw failure(502, 'Online narration is temporarily unavailable.');
      }
    })();
    pending.set(id, operation);
    try {
      return await operation;
    } finally {
      pending.delete(id);
    }
  };
}
