import type { HttpRequest } from '@azure/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
const tenantId = process.env.ENTRA_TENANT_ID;
const audience = process.env.ENTRA_API_AUDIENCE;
const jwks = tenantId
  ? createRemoteJWKSet(new URL(`https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`))
  : null;
export async function authenticate(request: HttpRequest) {
  if (!jwks || !tenantId || !audience) throw new Error('Identity is not configured');
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('Authentication required');
  const verified = await jwtVerify(token, jwks, {
    issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
    audience,
  });
  const subject = String(verified.payload.sub ?? verified.payload.oid ?? '');
  if (!subject) throw new Error('Missing subject');
  return { subject, email: String(verified.payload.preferred_username ?? '') };
}
export function allowed(email: string) {
  const values = (process.env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  return values.includes(email.toLowerCase());
}
