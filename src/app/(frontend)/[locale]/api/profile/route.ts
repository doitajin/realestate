import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'

export const PATCH = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const data: any = {}
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
  if (typeof body.phone === 'string') data.phone = body.phone.trim()
  if (typeof body.preferredLanguage === 'string') data.preferredLanguage = body.preferredLanguage
  if (typeof body.avatar === 'number') data.avatar = body.avatar
  if (body.avatar === null) data.avatar = null
  console.log('[Avatar Debug] PATCH /api/profile body.avatar:', body.avatar, 'type:', typeof body.avatar)
  // Property preferences are customer-only; agents must not set/overwrite them.
  const isAgent = user.role === 'agent'
  if (!isAgent) {
    if (typeof body.buyRentPreference === 'string') data.buyRentPreference = body.buyRentPreference
    if (typeof body.budgetMin === 'number' || body.budgetMin === null) data.budgetMin = body.budgetMin
    if (typeof body.budgetMax === 'number' || body.budgetMax === null) data.budgetMax = body.budgetMax
    if (Array.isArray(body.preferredLocations)) data.preferredLocations = body.preferredLocations
  }
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 8) {
      return NextResponse.json({ field: 'password', error: 'Password must be at least 8 characters.' }, { status: 400 })
    }
    data.password = body.password
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }

  try {
    console.log('[Avatar Debug] PATCH /api/profile saving user:', user.id, 'avatar data:', data.avatar)
    const updated = await payload.update({ collection: 'users', id: user.id, data, overrideAccess: true })
    console.log('[Avatar Debug] PATCH /api/profile saved updated.avatar:', updated.avatar)
    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone ?? '',
      preferredLanguage: updated.preferredLanguage ?? 'en',
      buyRentPreference: updated.buyRentPreference ?? 'buy',
      budgetMin: updated.budgetMin ?? null,
      budgetMax: updated.budgetMax ?? null,
      preferredLocations: updated.preferredLocations ?? [],
      avatar: updated.avatar,
      avatarUrl: typeof updated.avatar === 'object' && updated.avatar?.url ? updated.avatar.url : null,
    })
    console.log('[Avatar Debug] PATCH /api/profile response avatarUrl:', typeof updated.avatar === 'object' && updated.avatar?.url ? updated.avatar.url : null, 'updated.avatar:', updated.avatar)
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not update profile.' },
      { status: 400 },
    )
  }
}