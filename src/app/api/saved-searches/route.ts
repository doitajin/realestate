import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin } from '@/lib/auth'
import { addSavedSearchRecord, deleteSavedSearchRecord, listSavedSearches } from '@/lib/repo'
import type { PropertyPurpose, PropertyTypeSlug } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  const all = await listSavedSearches()
  const isStaff = ctx.user.role === 'admin' || ctx.user.role === 'super_admin'
  return NextResponse.json({
    docs: isStaff ? all : all.filter((s) => s.customerId === ctx.user.id),
  })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Sign in to create saved-search alerts' }, { status: 401 })
  }

  const body = (await req.json()) as {
    name?: string
    purpose?: PropertyPurpose
    propertyType?: PropertyTypeSlug
    locationId?: number
    minPrice?: number
    maxPrice?: number
    bedrooms?: number
  }
  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'Search name is required' }, { status: 400 })
  }

  const savedSearch = await addSavedSearchRecord({
    customerId: ctx.user.id,
    name: body.name.trim(),
    purpose: body.purpose,
    propertyType: body.propertyType,
    locationId: body.locationId,
    minPrice: body.minPrice,
    maxPrice: body.maxPrice,
    bedrooms: body.bedrooms,
    alertsEnabled: true,
  })
  return NextResponse.json({ savedSearch }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const id = Number(new URL(req.url).searchParams.get('id'))
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }
  const isStaff = ctx.user.role === 'admin' || ctx.user.role === 'super_admin'
  const deleted = await deleteSavedSearchRecord(id, ctx.user.id, isStaff)
  if (!deleted) {
    return NextResponse.json({ error: 'Saved search not found or forbidden' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
