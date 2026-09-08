import type { Payload } from 'payload'

export type ConsentPurpose =
  | 'essential'
  | 'marketing'
  | 'data_sharing'
  | 'ai_processing'
  | 'analytics'

export interface IncomingConsent {
  privacyAccepted?: boolean
  shareWithPartners?: boolean
  marketingOptIn?: boolean
  aiProcessingAccepted?: boolean
}

export interface ConsentRecordInput {
  email?: string
  subjectId?: number
  /** Map of purpose -> granted. Every entry is written as its own row. */
  purposes: Partial<Record<ConsentPurpose, boolean>>
  source: string
  relatedEnquiryId?: number
  ipAddress?: string
  userAgent?: string
  policyVersion?: string
}

/** Current privacy-notice version, so consent can be tied to the wording shown. */
export async function getPolicyVersion(payload: Payload): Promise<string> {
  try {
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    return (settings as any)?.legal?.privacyPolicyVersion || '1.0'
  } catch {
    return '1.0'
  }
}

/** Best-effort client IP for consent evidence (never thrown). */
export function clientIp(headers: Headers): string | undefined {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || undefined
  return headers.get('x-real-ip')?.trim() || undefined
}

/**
 * Writes one immutable row per purpose into `consent-logs`.
 *
 * Never throws: losing a consent log is logged but must not break a lead
 * capture or a registration flow.
 */
export async function recordConsent(
  payload: Payload,
  input: ConsentRecordInput,
): Promise<void> {
  const version = input.policyVersion ?? (await getPolicyVersion(payload))
  const entries = Object.entries(input.purposes) as Array<[ConsentPurpose, boolean]>

  for (const [purpose, granted] of entries) {
    if (typeof granted !== 'boolean') continue
    try {
      await payload.create({
        collection: 'consent-logs',
        overrideAccess: true,
        data: {
          subject: input.subjectId ?? undefined,
          email: input.email,
          purpose,
          granted,
          policyVersion: version,
          source: input.source,
          relatedEnquiry: input.relatedEnquiryId,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent?.slice(0, 500),
        } as any,
      })
    } catch (err) {
      console.error(`[consent] failed to record "${purpose}" for ${input.source}:`, err)
    }
  }
}

/** Normalises the consent block sent by the browser into purpose flags. */
export function toPurposes(consent: IncomingConsent | undefined): Partial<
  Record<ConsentPurpose, boolean>
> {
  return {
    essential: !!consent?.privacyAccepted,
    data_sharing: !!consent?.shareWithPartners,
    marketing: !!consent?.marketingOptIn,
    ai_processing: !!consent?.aiProcessingAccepted,
  }
}
