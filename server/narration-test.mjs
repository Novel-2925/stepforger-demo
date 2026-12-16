import assert from 'node:assert/strict';
import { createNarrationService } from './narration.mjs';

const requests = [];
const bytes = Buffer.alloc(512, 7);
const synthesize = createNarrationService({
  env: { AZURE_SPEECH_REGION: 'southeastasia', AZURE_SPEECH_KEY: 'local-test-key' },
  fetchAudio: async (url, options) => {
    requests.push({ url, ...options });
    return new Response(bytes, { headers: { 'content-type': 'audio/mpeg' } });
  },
});

const line = 'Kumusta! <Ihanda> ang mga gamit.';
const [first, replay] = await Promise.all([synthesize('fil', line), synthesize('fil', line)]);
assert.deepEqual(first, bytes);
assert.deepEqual(first, replay);
assert.deepEqual(await synthesize('fil', line), first);
assert.equal(requests.length, 1);
assert.equal(requests[0].url, 'https://southeastasia.tts.speech.microsoft.com/cognitiveservices/v1');
assert.match(requests[0].body, /xml:lang="fil-PH"/);
assert.match(requests[0].body, /fil-PH-AngeloNeural/);
assert.match(requests[0].body, /&lt;Ihanda&gt;/);
await synthesize('en', 'Hello! Get the supplies ready.');
assert.match(requests[1].body, /xml:lang="en-US"/);
assert.match(requests[1].body, /en-US-GuyNeural/);
await assert.rejects(synthesize('de', line), { status: 400 });
await assert.rejects(synthesize('fil', ' '), { status: 400 });
await assert.rejects(createNarrationService({ env: {} })('fil', line), { status: 503 });
const badAudio = createNarrationService({
  env: { AZURE_SPEECH_REGION: 'southeastasia', AZURE_SPEECH_KEY: 'local-test-key' },
  fetchAudio: async () => new Response('', { headers: { 'content-type': 'audio/mpeg' } }),
});
await assert.rejects(badAudio('fil', line), { status: 502 });
console.log('PASS voice routing, escaped SSML, concurrent requests, replay cache, and rejection of missing or empty audio');
