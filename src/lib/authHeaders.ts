import { readCookie } from './mfaSession'

export function authHeaders(input: Headers | Record<string, any>): Headers {
  const headers = new Headers(input)
  // Preserve Origin / Fetch Metadata and MFA cookies. Never accept cross-site
  // cookie authentication merely because it was promoted to a JWT header.
  const token = readCookie(headers, 'payload-token')
  if (!headers.has('authorization') && token && headers.get('sec-fetch-site') !== 'cross-site') {
    headers.set('authorization', `JWT ${token}`)
  }
  headers.set('DisableAutologin', 'true')
  return headers
}
