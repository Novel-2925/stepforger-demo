import crypto from 'node:crypto';

const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export class InvalidFirebaseIdTokenError extends Error {}
export class FirebaseTokenVerifierUnavailableError extends Error {}

function decodeSegment(segment) {
  try {
    return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
  } catch {
    throw new InvalidFirebaseIdTokenError('Malformed Firebase ID token.');
  }
}

export function createFirebaseIdTokenVerifier({
  projectId,
  teacherUid,
  fetcher = fetch,
  certificatesUrl = CERTS_URL,
  now = () => Date.now(),
} = {}) {
  if (!projectId || !teacherUid) throw new TypeError('Firebase project ID and authorized teacher UID are required.');

  let certificates = null;
  let certificatesExpireAt = 0;

  async function getCertificates(forceRefresh = false) {
    if (!forceRefresh && certificates && now() < certificatesExpireAt) return certificates;
    let response;
    try {
      response = await fetcher(certificatesUrl, { signal: AbortSignal.timeout(5000) });
    } catch {
      throw new FirebaseTokenVerifierUnavailableError('Unable to retrieve Firebase signing certificates.');
    }
    if (!response.ok) throw new FirebaseTokenVerifierUnavailableError('Unable to retrieve Firebase signing certificates.');

    try {
      const body = await response.json();
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid certificate response.');
      certificates = body;
      const cacheControl = response.headers.get('cache-control') ?? '';
      const maxAge = Number(cacheControl.match(/max-age=(\d+)/i)?.[1] ?? 3600);
      certificatesExpireAt = now() + Math.max(0, maxAge) * 1000;
      return certificates;
    } catch {
      certificates = null;
      certificatesExpireAt = 0;
      throw new FirebaseTokenVerifierUnavailableError('Firebase signing certificates were invalid.');
    }
  }

  return async function verifyFirebaseIdToken(token) {
    if (typeof token !== 'string' || token.length > 16_384) throw new InvalidFirebaseIdTokenError('Malformed Firebase ID token.');
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(part => !part)) throw new InvalidFirebaseIdTokenError('Malformed Firebase ID token.');

    const header = decodeSegment(parts[0]);
    const claims = decodeSegment(parts[1]);
    if (!header || typeof header !== 'object' || Array.isArray(header) ||
        !claims || typeof claims !== 'object' || Array.isArray(claims)) {
      throw new InvalidFirebaseIdTokenError('Malformed Firebase ID token.');
    }
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      throw new InvalidFirebaseIdTokenError('Unsupported Firebase ID token signature.');
    }

    const currentTime = Math.floor(now() / 1000);
    if (claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}` ||
        claims.sub !== teacherUid || !claims.sub || !Number.isFinite(claims.exp) || claims.exp <= currentTime ||
        !Number.isFinite(claims.iat) || claims.iat > currentTime + 60 ||
        claims.iat >= claims.exp || !Number.isFinite(claims.auth_time) ||
        claims.auth_time > currentTime + 60 || claims.auth_time > claims.iat) {
      throw new InvalidFirebaseIdTokenError('Firebase ID token is not authorized for this teacher.');
    }

    let signingCerts = await getCertificates();
    if (!signingCerts[header.kid]) {
      signingCerts = await getCertificates(true);
    }
    const certificate = signingCerts[header.kid];
    if (typeof certificate !== 'string') throw new InvalidFirebaseIdTokenError('Unknown Firebase signing key.');

    let valid = false;
    try {
      valid = crypto.verify(
        'RSA-SHA256',
        Buffer.from(`${parts[0]}.${parts[1]}`),
        certificate,
        Buffer.from(parts[2], 'base64url'),
      );
    } catch {
      throw new InvalidFirebaseIdTokenError('Invalid Firebase ID token signature.');
    }
    if (!valid) throw new InvalidFirebaseIdTokenError('Invalid Firebase ID token signature.');
    return claims;
  };
}
