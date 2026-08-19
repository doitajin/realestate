import type { Payload } from 'payload'

/**
 * Authenticate the current request against Payload.
 *
 * IMPORTANT: In this Payload runtime, `payload.auth({ headers })` does NOT
 * reliably extract the session token from the `payload-token` *cookie* when
 * only a `Headers` object is supplied — it only reads the `Authorization`
 * header. All dashboard pages/proxy/routes pass `headers()`/`req.headers`,
 * which carry the cookie, so `payload.auth` was resolving no user (universal
 * 401/403). To fix this robustly we extract the token from the cookie (or the
 * existing Authorization header) and re-present it as `Authorization: JWT ***
 * which Payload verifies correctly.
 */
export async function authenticate(
  payload: Payload,
  headers: Headers | Record<string, any> | any,
): Promise<{ user: any }> {
  // Accept either a Headers instance or a plain object with a get() method.
  const get = (name: string): string | null => {
    if (headers && typeof headers.get === 'function') return headers.get(name)
    if (headers && typeof headers[name] === 'string') return headers[name]
    return null
  }

  const cookie = get('cookie') || ''
  const fromCookie = cookie.match(/payload-token=([^;]+)/)?.[1]
  const authHeader = get('authorization') || ''
  const fromAuth = authHeader.startsWith('JWT ') ? authHeader.slice(4) : authHeader
  const token = fromCookie || fromAuth

  const authHeaders = new Headers()
  if (token) authHeaders.set('Authorization', `JWT ${token}`)

  return payload.auth({ headers: authHeaders as any })
}
