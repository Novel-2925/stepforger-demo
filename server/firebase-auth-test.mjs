import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createFirebaseIdTokenVerifier, InvalidFirebaseIdTokenError } from './firebase-auth.mjs';

const projectId = 'stepforger-test-project';
const teacherUid = 'authorized-test-uid';
const now = 1_800_000_000_000;
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicCert = publicKey.export({ type: 'spki', format: 'pem' });
const fetcher = async () => new Response(JSON.stringify({ 'test-key': publicCert }), {
  status: 200,
  headers: { 'cache-control': 'public, max-age=300', 'content-type': 'application/json' },
});
const verify = createFirebaseIdTokenVerifier({
  projectId,
  teacherUid,
  fetcher,
  now: () => now,
});

function token(overrides = {}, signingKey = privateKey) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test-key', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: teacherUid,
    exp: now / 1000 + 3600,
    iat: now / 1000,
    auth_time: now / 1000,
    email: 'mimingkobi@gmail.com',
    ...overrides,
  })).toString('base64url');
  const signed = `${header}.${payload}`;
  return `${signed}.${crypto.sign('RSA-SHA256', Buffer.from(signed), signingKey).toString('base64url')}`;
}

const claims = await verify(token());
assert.equal(claims.sub, teacherUid);
await assert.rejects(() => verify(token({ sub: 'another-user' })), InvalidFirebaseIdTokenError);
await assert.rejects(() => verify(token({ aud: 'another-project' })), InvalidFirebaseIdTokenError);
await assert.rejects(() => verify(token({ exp: now / 1000 - 1 })), InvalidFirebaseIdTokenError);
const signedToken = token();
const [signedHeader, signedPayload, signature] = signedToken.split('.');
const tamperedToken = `${signedHeader}.${signedPayload}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
await assert.rejects(() => verify(tamperedToken), InvalidFirebaseIdTokenError);
console.log('PASS Firebase ID token signature, project, teacher UID, expiry, and tamper checks');
