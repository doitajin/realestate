import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { NextRequest, NextResponse } from 'next/server'
import type {
  DocumentAccessLevel,
  LocationPrecision,
  Property,
  PropertyDocument,
  UserAccount,
  UserRole,
} from './types'

export const SESSION_COOKIE_NAME = 'op_session'
export const MFA_COOKIE_NAME = 'op_mfa_verified'

const globalForSecret = globalThis as typeof globalThis & {
  __opSessionSecret?: string
  __opRateLimitMap?: Map<string, { count: number; resetAt: number }>
}

function getSigningSecret(): string {
  const envSecret = process.env.PAYLOAD_SECRET || process.env.SESSION_SECRET
  if (envSecret && envSecret.trim().length >= 16) {
    return envSecret.trim()
  }
  if (!globalForSecret.__opSessionSecret) {
    globalForSecret.__opSessionSecret = randomBytes(32).toString('hex')
  }
  return globalForSecret.__opSessionSecret
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string | undefined): boolean {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, hex] = storedHash.split(':')
  if (!salt || !hex) return false
  try {
    const derived = scryptSync(password, salt, 64)
    const expected = Buffer.from(hex, 'hex')
    if (derived.length !== expected.length) return false
    return timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export interface SessionPayload {
  uid: number
  sv: number
  exp: number
}

export function signToken(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', getSigningSecret()).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifyToken<T extends { exp?: number }>(token: string | undefined): T | null {
  if (!token || !token.includes('.')) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expectedSig = createHmac('sha256', getSigningSecret()).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function createSessionToken(userId: number, sessionVersion: number): string {
  const payload: SessionPayload = {
    uid: userId,
    sv: sessionVersion,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  }
  return signToken(payload)
}

export function createMfaToken(userId: number, sessionVersion: number): string {
  return signToken({
    uid: userId,
    sv: sessionVersion,
    mfa: true,
    exp: Date.now() + 8 * 60 * 60 * 1000,
  })
}

export function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto') || ''
  if (proto.toLowerCase().includes('https')) return true
  try {
    return new URL(req.url).protocol === 'https:'
  } catch {
    return process.env.NODE_ENV === 'production'
  }
}

export function appendSessionCookie(res: NextResponse, req: NextRequest, token: string, maxAgeSec = 604800) {
  const secure = isHttpsRequest(req)
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ]
  if (secure) {
    parts.push('Secure', 'Partitioned')
  }
  res.headers.append('Set-Cookie', parts.join('; '))
}

export function appendMfaCookie(res: NextResponse, req: NextRequest, token: string, maxAgeSec = 28800) {
  const secure = isHttpsRequest(req)
  const parts = [
    `${MFA_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ]
  if (secure) {
    parts.push('Secure', 'Partitioned')
  }
  res.headers.append('Set-Cookie', parts.join('; '))
}

export function clearAuthCookies(res: NextResponse, req: NextRequest) {
  appendSessionCookie(res, req, '', 0)
  appendMfaCookie(res, req, '', 0)
}

export function verifySameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true

  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  if (origin && host) {
    try {
      const originHost = new URL(origin).host
      if (originHost === host) return true
    } catch {
      return false
    }
    return false
  }
  // Allow server-to-server / curl calls without Origin header or explicit X-Requested-With
  return !origin || req.headers.get('x-requested-with') === 'XMLHttpRequest'
}

export function checkRateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  if (!globalForSecret.__opRateLimitMap) {
    globalForSecret.__opRateLimitMap = new Map()
  }
  const map = globalForSecret.__opRateLimitMap
  const now = Date.now()
  const existing = map.get(key)
  if (!existing || now > existing.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (existing.count >= limit) {
    return false
  }
  existing.count += 1
  return true
}

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return '127.0.0.1'
}

const ACCESS_RANK: Record<DocumentAccessLevel, number> = {
  public: 0,
  customer: 1,
  agent: 2,
  admin: 3,
  super_admin: 4,
}

export function roleRank(role: UserRole | null | undefined): number {
  if (!role) return 0
  return ACCESS_RANK[role] ?? 0
}

export function canReadDocument(level: DocumentAccessLevel, role: UserRole | null | undefined): boolean {
  if (!(level in ACCESS_RANK)) return false
  return roleRank(role) >= ACCESS_RANK[level]
}

export function maskCoordinates(
  lat: number,
  lng: number,
  precision: LocationPrecision = 'exact',
): { latitude: number; longitude: number } {
  if (precision === 'hidden') {
    // Governorate center fallback rounded to 1 decimal
    return {
      latitude: Math.round(lat * 10) / 10,
      longitude: Math.round(lng * 10) / 10,
    }
  }
  if (precision === 'approximate') {
    return {
      latitude: Math.round(lat * 100) / 100,
      longitude: Math.round(lng * 100) / 100,
    }
  }
  return { latitude: lat, longitude: lng }
}

export function sanitizePublicUser(user: UserAccount): UserAccount {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    preferredLanguage: user.preferredLanguage,
    mfaEnabled: user.mfaEnabled,
    deletionRequestedAt: user.deletionRequestedAt,
    preferences: user.preferences,
  }
}

export function filterDocumentsForRole(
  docs: PropertyDocument[] | undefined,
  role: UserRole | null | undefined,
): PropertyDocument[] {
  if (!docs || docs.length === 0) return []
  return docs.filter((d) => canReadDocument(d.accessLevel, role))
}

export function toPublicProperty(property: Property, role: UserRole | null | undefined): Property {
  const coords = maskCoordinates(
    property.latitude,
    property.longitude,
    property.locationPrecision || 'exact',
  )
  return {
    ...property,
    latitude: coords.latitude,
    longitude: coords.longitude,
    documents: filterDocumentsForRole(property.documents, role),
  }
}

export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}
