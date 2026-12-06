import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'
import {
  createPropertyListing,
  listAgents,
  listProperties,
  updatePropertyListing,
} from '@/lib/repo'
import { toPublicProperty } from '@/lib/security'
import type { PropertyStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

const createListingSchema = z.object({
  titleEn: z.string().min(4),
  titleAr: z.string().optional().default(''),
  shortDescriptionEn: z.string().min(10),
  shortDescriptionAr: z.string().optional().default(''),
  descriptionEn: z.string().min(15),
  descriptionAr: z.string().optional().default(''),
  purpose: z.enum(['sale', 'rent', 'lease']),
  propertyType: z.enum(['villa', 'apartment', 'penthouse', 'townhouse', 'office', 'plot']),
  price: z.coerce.number().positive(),
  pricePeriod: z.enum(['total', 'monthly', 'yearly']).default('total'),
  locationId: z.coerce.number().int().positive(),
  areaSqm: z.coerce.number().positive(),
  bedrooms: z.coerce.number().int().min(0).max(20).nullable().optional(),
  bathrooms: z.coerce.number().int().min(0).max(20).nullable().optional(),
  furnishing: z.enum(['fully_furnished', 'semi_furnished', 'unfurnished']).default('unfurnished'),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  locationPrecision: z.enum(['exact', 'approximate', 'hidden']).default('exact'),
  images: z.array(z.string()).default([]),
  documents: z
    .array(
      z.object({
        id: z.string(),
        title: z.object({ en: z.string(), ar: z.string() }),
        filename: z.string(),
        mimeType: z.string(),
        accessLevel: z.enum(['public', 'customer', 'agent', 'admin', 'super_admin']),
        docType: z.enum(['floor_plan', 'title_deed', 'brochure', 'permit']),
      }),
    )
    .optional(),
  submitForReview: z.boolean().optional(),
  publishImmediately: z.boolean().optional(),
})

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ctx = await getAuthContext(req)
  const includeAll = searchParams.get('includeAll') === 'true'
  const purpose = searchParams.get('purpose')
  const propertyType = searchParams.get('propertyType')
  const location = searchParams.get('location')
  const furnishing = searchParams.get('furnishing')
  const minPrice = Number(searchParams.get('minPrice') || 0)
  const maxPrice = Number(searchParams.get('maxPrice') || 0)
  const bedrooms = Number(searchParams.get('bedrooms') || 0)
  const sort = searchParams.get('sort') || 'newest'
  const q = (searchParams.get('q') || '').trim().toLowerCase()
  const page = Math.max(1, Number(searchParams.get('page') || 1))
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 12)))

  const all = await listProperties()
  const isStaff = ctx && (ctx.user.role === 'admin' || ctx.user.role === 'super_admin')
  const isAgent = ctx && ctx.user.role === 'agent'
  const agentList = isAgent ? await listAgents() : []
  const myAgentProfile = isAgent ? agentList.find((a) => a.userId === ctx.user.id) : undefined

  let docs = all.filter((p) => {
    if (includeAll && isStaff) return true
    if (includeAll && isAgent) {
      return (
        (myAgentProfile ? p.assignedAgentId === myAgentProfile.id : false) ||
        (p.status === 'published' && p.visibility === 'public')
      )
    }
    return p.status === 'published' && p.visibility === 'public'
  })

  if (purpose && purpose !== 'all') {
    docs = docs.filter((p) => p.purpose === purpose)
  }
  if (propertyType && propertyType !== 'all') {
    docs = docs.filter((p) => p.propertyType === propertyType)
  }
  if (location && location !== 'all') {
    docs = docs.filter(
      (p) =>
        p.locationSlug === location ||
        String(p.locationId) === location ||
        (location === 'muscat' && p.locationId >= 40 && p.locationId <= 48),
    )
  }
  if (furnishing && furnishing !== 'all') {
    docs = docs.filter((p) => p.furnishing === furnishing)
  }
  if (minPrice > 0) {
    docs = docs.filter((p) => p.price >= minPrice)
  }
  if (maxPrice > 0) {
    docs = docs.filter((p) => p.price <= maxPrice)
  }
  if (bedrooms > 0) {
    docs = docs.filter((p) => (p.bedrooms ?? 0) >= bedrooms)
  }
  if (q) {
    docs = docs.filter(
      (p) =>
        p.title.en.toLowerCase().includes(q) ||
        p.title.ar.toLowerCase().includes(q) ||
        p.locationName.en.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q),
    )
  }

  docs = [...docs].sort((a, b) => {
    if (sort === 'price-asc') return a.price - b.price
    if (sort === 'price-desc') return b.price - a.price
    if (sort === 'area-desc') return b.areaSqm - a.areaSqm
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  })

  const totalDocs = docs.length
  const totalPages = Math.max(1, Math.ceil(totalDocs / limit))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * limit
  const paged = docs.slice(start, start + limit).map((p) => toPublicProperty(p, ctx?.user.role))

  return NextResponse.json({
    docs: paged,
    totalDocs,
    page: safePage,
    totalPages,
    limit,
  })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
  if (!gate.ok) return gate.response

  try {
    const json = await req.json()
    const parsed = createListingSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid listing payload' },
        { status: 400 },
      )
    }

    const isStaff = gate.ctx.user.role === 'admin' || gate.ctx.user.role === 'super_admin'
    let status: PropertyStatus = 'draft'
    if (parsed.data.publishImmediately && isStaff) {
      status = 'published'
    } else if (parsed.data.submitForReview) {
      status = 'pending_review'
    }

    const agents = await listAgents()
    const matchingAgent = agents.find((a) => a.userId === gate.ctx.user.id)
    const assignedAgentId = matchingAgent?.id || agents[0]?.id || 144

    const property = await createPropertyListing({
      titleEn: parsed.data.titleEn,
      titleAr: parsed.data.titleAr || parsed.data.titleEn,
      shortDescriptionEn: parsed.data.shortDescriptionEn,
      shortDescriptionAr: parsed.data.shortDescriptionAr || parsed.data.shortDescriptionEn,
      descriptionEn: parsed.data.descriptionEn,
      descriptionAr: parsed.data.descriptionAr || parsed.data.descriptionEn,
      purpose: parsed.data.purpose,
      propertyType: parsed.data.propertyType,
      price: parsed.data.price,
      pricePeriod: parsed.data.pricePeriod,
      locationId: parsed.data.locationId,
      areaSqm: parsed.data.areaSqm,
      bedrooms: parsed.data.bedrooms ?? null,
      bathrooms: parsed.data.bathrooms ?? null,
      furnishing: parsed.data.furnishing,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      locationPrecision: parsed.data.locationPrecision,
      images: parsed.data.images,
      documents: parsed.data.documents,
      assignedAgentId,
      status,
      actorName: gate.ctx.user.name.en,
      actorRole: gate.ctx.user.role,
    })

    return NextResponse.json({ property }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to create listing' }, { status: 400 })
  }
}

export async function PATCH(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
  if (!gate.ok) return gate.response

  const body = (await req.json()) as {
    id?: number
    status?: PropertyStatus
    rejectionReason?: string
    price?: number
    titleEn?: string
    titleAr?: string
    shortDescriptionEn?: string
    descriptionEn?: string
    images?: string[]
  }
  if (!body.id) {
    return NextResponse.json({ error: 'Listing id is required' }, { status: 400 })
  }

  const all = await listProperties()
  const existing = all.find((p) => p.id === body.id)
  if (!existing) {
    return NextResponse.json({ error: 'Property not found' }, { status: 404 })
  }

  const isStaff = gate.ctx.user.role === 'admin' || gate.ctx.user.role === 'super_admin'
  if (!isStaff) {
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === gate.ctx.user.id)
    if (!myAgent || existing.assignedAgentId !== myAgent.id) {
      return NextResponse.json({ error: 'Agents may edit only their assigned listings' }, { status: 403 })
    }
    if (body.status && body.status !== 'pending_review' && body.status !== 'draft') {
      return NextResponse.json({ error: 'Only admins can approve, publish, or reject listings' }, { status: 403 })
    }
  }

  const patch: Partial<typeof existing> = {}
  if (body.status) patch.status = body.status
  if (body.rejectionReason !== undefined) patch.rejectionReason = body.rejectionReason
  if (typeof body.price === 'number' && body.price > 0) patch.price = body.price
  if (body.titleEn) patch.title = { ...existing.title, en: body.titleEn, ar: body.titleAr || existing.title.ar }
  if (body.shortDescriptionEn) {
    patch.shortDescription = { ...existing.shortDescription, en: body.shortDescriptionEn }
  }
  if (body.descriptionEn) {
    patch.description = { ...existing.description, en: body.descriptionEn }
  }
  if (Array.isArray(body.images) && body.images.length > 0) patch.images = body.images

  const updated = await updatePropertyListing(
    body.id,
    patch,
    gate.ctx.user.name.en,
    gate.ctx.user.role,
  )
  return NextResponse.json({ property: updated })
}
