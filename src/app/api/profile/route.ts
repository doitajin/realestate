import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'
import { avatarUrlFromMedia, type AvatarValue } from '@/lib/avatar'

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
  if (body.avatar === null) {
    data.avatar = null
  } else if (typeof body.avatar === 'number') {
    data.avatar = body.avatar
  } else if (typeof body.avatar === 'string' && body.avatar.trim() !== '') {
    data.avatar = Number.isInteger(Number(body.avatar)) ? Number(body.avatar) : body.avatar.trim()
  }
  const isAgent = user.role === 'agent'
  if (!isAgent) {
    if (typeof body.buyRentPreference === 'string') data.buyRentPreference = body.buyRentPreference
    if (typeof body.budgetMin === 'number' || body.budgetMin === null) data.budgetMin = body.budgetMin
    if (typeof body.budgetMax === 'number' || body.budgetMax === null) data.budgetMax = body.budgetMax
    if (Array.isArray(body.preferredLocations)) data.preferredLocations = body.preferredLocations
  }
  const hasAgentBioUpdate = isAgent && typeof body.bio === 'string'
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 8) {
      return NextResponse.json({ field: 'password', error: 'Password must be at least 8 characters.' }, { status: 400 })
    }
    data.password = body.password
  }
  if (Object.keys(data).length === 0 && !hasAgentBioUpdate) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }

  try {
    // depth: 1 so the avatar upload relation comes back populated and we can
    // return a usable `avatarUrl` instead of a bare media id.
    const updated =
      Object.keys(data).length > 0
        ? await payload.update({
            collection: 'users',
            id: user.id,
            data,
            depth: 1,
            overrideAccess: true,
          })
        : await payload.findByID({
            collection: 'users',
            id: user.id,
            depth: 1,
            overrideAccess: true,
          })

    let updatedBio: string | undefined
    if (hasAgentBioUpdate) {
      const targetLocale = body.locale === 'ar' ? 'ar' : 'en'
      const agentRes = await payload.find({
        collection: 'agents',
        where: { user: { equals: user.id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (agentRes.docs[0]) {
        const nextAgent = await payload.update({
          collection: 'agents',
          id: agentRes.docs[0].id,
          data: { bio: body.bio.trim() },
          locale: targetLocale as any,
          overrideAccess: true,
        })
        updatedBio = typeof nextAgent.bio === 'string' ? nextAgent.bio : body.bio.trim()
      }
    }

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
      avatarUrl: avatarUrlFromMedia(updated.avatar as AvatarValue),
      ...(updatedBio !== undefined ? { bio: updatedBio } : {}),
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not update profile.' },
      { status: 400 },
    )
  }
}