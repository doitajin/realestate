/**
 * AI booking tools — let the assistant create enquiries and viewing requests
 * on behalf of the logged-in user.
 *
 * Design notes:
 *  - Tools are built per request with the authenticated user + Payload instance
 *    captured in a closure, so a tool can never act as another user.
 *  - Tools never throw. They return a structured result the model can recover
 *    from (ask the user for the missing detail, or report the failure).
 *  - Consent: Oman PDPL requires verifiable consent before processing an
 *    enquiry. `createEnquiry` refuses to run until the user has explicitly
 *    agreed; the consent record is stored with the enquiry and written to the
 *    append-only consent register, exactly like the web form does.
 *  - Viewing booking mirrors /api/viewings: a future date is required and only
 *    one active viewing is allowed per property per day.
 */
import { tool } from 'ai'
import { z } from 'zod'
import type { Payload } from 'payload'
import {
  clientIp,
  getPolicyVersion,
  recordConsent,
  toPurposes,
  type IncomingConsent,
} from '@/lib/consent'

export interface BookingToolContext {
  payload: Payload
  /** Authenticated user (the assistant route rejects anonymous callers). */
  user: { id: number | string; email?: string | null; role?: string | null }
  headers: Headers
}

export interface BookingToolResult {
  ok: boolean
  /** Short, user-facing summary the model can repeat. */
  summary: string
  id?: number
  requestedDate?: string
  /** Hint telling the model what to ask the user for before retrying. */
  needsUserInput?: 'property' | 'date' | 'consent' | 'message'
}

const success = (r: Omit<BookingToolResult, 'ok'>): BookingToolResult => ({ ok: true, ...r })

const failure = (
  summary: string,
  needsUserInput?: BookingToolResult['needsUserInput'],
): BookingToolResult => ({ ok: false, summary, ...(needsUserInput ? { needsUserInput } : {}) })

type PropertyRef = { propertyId?: number; propertySlug?: string }

/**
 * Resolve a property from an id or a slug. Slugs are what the assistant sees in
 * the listing context (`/properties/<slug>`), so both are accepted.
 */
async function resolvePropertyId(
  payload: Payload,
  ref: PropertyRef,
): Promise<{ id?: number; notFound?: boolean }> {
  if (ref.propertyId && !Number.isNaN(ref.propertyId)) return { id: Number(ref.propertyId) }

  if (ref.propertySlug) {
    const found = await payload
      .find({
        collection: 'properties',
        where: { slug: { equals: ref.propertySlug } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null)
    const id = (found?.docs?.[0] as { id?: number } | undefined)?.id
    if (id) return { id: Number(id) }
    return { notFound: true }
  }

  return {}
}

/** Localized text fields may be stored as a string or an { en, ar } object. */
function localizedTitle(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const v = value as { en?: string; ar?: string }
    return v.en ?? v.ar
  }
  return undefined
}

export function buildBookingTools(ctx: BookingToolContext) {
  const createEnquiry = tool({
    description:
      'Create a property enquiry (lead) for the logged-in user so an agent can follow up. ' +
      'Only call this after the user clearly asked to be contacted or to send an enquiry, AND ' +
      'has explicitly agreed to the privacy policy - set privacyAccepted=true only then. ' +
      'Never invent contact details or a message; use what the user actually said.',
    inputSchema: z.object({
      propertyId: z.number().int().positive().optional().describe('Numeric property id, when known.'),
      propertySlug: z
        .string()
        .optional()
        .describe('Property slug, e.g. "almouj-villa-3" from /properties/almouj-villa-3.'),
      message: z.string().min(1).describe("The enquiry message, in the user's own words."),
      name: z.string().optional().describe('Contact name if the user gave one.'),
      email: z.string().optional().describe('Contact email if the user gave one.'),
      phone: z.string().optional().describe('Contact phone if the user gave one.'),
      preferredContactMethod: z
        .enum(['email', 'phone', 'whatsapp'])
        .optional()
        .describe('How the user prefers to be contacted.'),
      enquiryType: z
        .enum(['general', 'brochure_download', 'site_visit', 'investment_consultation'])
        .optional(),
      unitInterest: z.enum(['any', '1bed', '2bed', '3bed+', 'villa', 'investment']).optional(),
      privacyAccepted: z
        .boolean()
        .describe('Must be true - only after the user explicitly agreed to the privacy policy.'),
      shareWithPartners: z.boolean().optional(),
      marketingOptIn: z.boolean().optional(),
      aiProcessingAccepted: z
        .boolean()
        .optional()
        .describe('Defaults to true: the enquiry is submitted through the AI assistant.'),
    }),
    execute: async (input): Promise<BookingToolResult> => {
      const resolved = await resolvePropertyId(ctx.payload, input)
      if (resolved.notFound) {
        return failure(
          `I could not find a property matching "${input.propertySlug}". Ask the user which property they mean.`,
          'property',
        )
      }
      if (!input.privacyAccepted) {
        return failure(
          'The user has not agreed to the privacy policy yet. Ask for explicit consent before creating the enquiry.',
          'consent',
        )
      }
      if (!input.message?.trim()) {
        return failure(
          'An enquiry message is required. Ask the user what they would like to say.',
          'message',
        )
      }

      try {
        let assignedAgent: number | undefined
        let propertyTitle: string | undefined

        if (resolved.id) {
          const prop = await ctx.payload
            .findByID({ collection: 'properties', id: resolved.id, depth: 0, overrideAccess: true })
            .catch(() => null)
          if (!prop) {
            return failure('That property no longer exists. Ask the user to pick another listing.', 'property')
          }
          propertyTitle = localizedTitle((prop as any)?.title)
          if ((prop as any)?.assignedAgent) assignedAgent = Number((prop as any).assignedAgent)
        }

        const policyVersion = await getPolicyVersion(ctx.payload)
        const now = new Date().toISOString()
        const incoming: IncomingConsent = {
          privacyAccepted: true,
          shareWithPartners: !!input.shareWithPartners,
          marketingOptIn: !!input.marketingOptIn,
          // The enquiry is created by the assistant itself, so AI processing is
          // inherent to this submission.
          aiProcessingAccepted: input.aiProcessingAccepted !== false,
        }

        const enquiry = await ctx.payload.create({
          collection: 'enquiries',
          data: {
            customer: ctx.user.id,
            property: resolved.id,
            guestName: input.name,
            guestEmail: input.email,
            guestPhone: input.phone,
            enquiryType: input.enquiryType ?? 'general',
            unitInterest: input.unitInterest ?? 'any',
            message: input.message.trim(),
            preferredContactMethod: input.preferredContactMethod ?? 'email',
            assignedAgent,
            consent: {
              privacyAccepted: incoming.privacyAccepted,
              shareWithPartners: incoming.shareWithPartners,
              marketingOptIn: incoming.marketingOptIn,
              aiProcessingAccepted: incoming.aiProcessingAccepted,
              policyVersion,
              consentedAt: now,
            },
          } as any,
          user: ctx.user as any,
        })

        // Append-only evidence of consent, same as the web form.
        void recordConsent(ctx.payload, {
          email: (ctx.user as any)?.email ?? input.email,
          subjectId: Number(ctx.user.id),
          purposes: toPurposes(incoming),
          source: 'ai_assistant',
          relatedEnquiryId: Number(enquiry.id),
          ipAddress: clientIp(ctx.headers),
          userAgent: ctx.headers.get('user-agent') ?? undefined,
          policyVersion,
        })

        return success({
          summary: `Enquiry created${propertyTitle ? ` for ${propertyTitle}` : ''} (reference #${enquiry.id}). An agent will follow up.`,
          id: Number(enquiry.id),
        })
      } catch (err) {
        console.error('[ai-tools] createEnquiry failed:', (err as Error)?.message)
        return failure(
          'The enquiry could not be created because of a server error. Tell the user to try again shortly.',
        )
      }
    },
  })

  const bookViewing = tool({
    description:
      'Book a property viewing request for the logged-in user. Only call this after the user ' +
      'clearly asked to book or schedule a viewing and gave a specific date (and time if they ' +
      'mentioned one). The date must be in the future.',
    inputSchema: z.object({
      propertyId: z.number().int().positive().optional().describe('Numeric property id, when known.'),
      propertySlug: z.string().optional().describe('Property slug from /properties/<slug>.'),
      date: z.string().describe('Requested date in YYYY-MM-DD format.'),
      time: z.string().optional().describe('Requested time in 24h HH:MM format. Defaults to 10:00.'),
      customerNotes: z.string().optional().describe('Anything the user wants the agent to know.'),
    }),
    execute: async (input): Promise<BookingToolResult> => {
      const resolved = await resolvePropertyId(ctx.payload, input)
      if (resolved.notFound) {
        return failure(
          `I could not find a property matching "${input.propertySlug}". Ask the user which property they mean.`,
          'property',
        )
      }
      if (!resolved.id) {
        return failure('I need to know which property to view. Ask the user which listing.', 'property')
      }

      const time = input.time?.trim() || '10:00'
      const requestedDate = new Date(`${input.date}T${time}:00`)
      if (Number.isNaN(requestedDate.getTime())) {
        return failure(
          'That date could not be understood. Ask the user for a date like YYYY-MM-DD.',
          'date',
        )
      }
      if (requestedDate.getTime() <= Date.now()) {
        return failure('The viewing date must be in the future. Ask the user for a later date.', 'date')
      }

      try {
        const prop = await ctx.payload
          .findByID({ collection: 'properties', id: resolved.id, depth: 0, overrideAccess: true })
          .catch(() => null)
        if (!prop) {
          return failure('That property no longer exists. Ask the user to pick another listing.', 'property')
        }
        const propertyTitle = localizedTitle((prop as any)?.title) ?? 'the property'

        // One active viewing per property per day (mirrors /api/viewings).
        const startOfDay = new Date(requestedDate)
        startOfDay.setHours(0, 0, 0, 0)
        const endOfDay = new Date(startOfDay)
        endOfDay.setDate(endOfDay.getDate() + 1)

        const existing = await ctx.payload.find({
          collection: 'viewing-requests',
          where: {
            and: [
              { property: { equals: resolved.id } },
              { requestedDate: { greater_than_equal: startOfDay.toISOString() } },
              { requestedDate: { less_than: endOfDay.toISOString() } },
              { status: { not_in: ['cancelled', 'completed', 'no_show'] } },
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })

        if ((existing?.totalDocs ?? 0) > 0) {
          return failure(
            `A viewing for ${propertyTitle} is already booked on ${input.date}. Suggest another date.`,
            'date',
          )
        }

        // Link to an existing lead for this customer+property when available.
        let leadId: number | undefined
        const leadRes = await ctx.payload
          .find({
            collection: 'enquiries',
            where: {
              and: [
                { customer: { equals: ctx.user.id } },
                { property: { equals: resolved.id } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
          .catch(() => ({ docs: [] as any[] }))
        if (leadRes.docs[0]) leadId = Number(leadRes.docs[0].id)

        const viewing = await ctx.payload.create({
          collection: 'viewing-requests',
          data: {
            customer: ctx.user.id,
            lead: leadId,
            property: resolved.id,
            requestedDate: requestedDate.toISOString(),
            assignedAgent: (prop as any).assignedAgent ? Number((prop as any).assignedAgent) : undefined,
            customerNotes: input.customerNotes ?? undefined,
          } as any,
          user: ctx.user as any,
        })

        const when = requestedDate.toISOString().replace('T', ' ').slice(0, 16)
        return success({
          summary: `Viewing requested for ${propertyTitle} on ${when} (reference #${viewing.id}). It is pending agent confirmation.`,
          id: Number(viewing.id),
          requestedDate: requestedDate.toISOString(),
        })
      } catch (err) {
        console.error('[ai-tools] bookViewing failed:', (err as Error)?.message)
        return failure(
          'The viewing request could not be created because of a server error. Tell the user to try again shortly.',
        )
      }
    },
  })

  return { createEnquiry, bookViewing }
}
