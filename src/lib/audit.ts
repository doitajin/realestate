import type { Payload } from 'payload'

const SENSITIVE_KEYS = ['password', 'hash', 'salt', 'reset_password_token', 'token']

function redact(value: unknown): unknown {
  if (value === null || value === undefined) return value
  if (typeof value !== 'object') return value
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.includes(k.toLowerCase())) {
      out[k] = '[redacted]'
    } else if (typeof v === 'object' && v !== null) {
      out[k] = redact(v)
    } else {
      out[k] = v
    }
  }
  return out
}

export type AuditAction =
  | 'user_created'
  | 'user_suspended'
  | 'user_reactivated'
  | 'user_deleted'
  | 'role_changed'
  | 'role_created'
  | 'role_updated'
  | 'role_deleted'
  | 'permission_changed'
  | 'property_published'
  | 'property_archived'
  | 'price_changed'
  | 'lead_assigned'
  | 'lead_status_changed'
  | 'viewing_cancelled'
  | 'settings_changed'
  | 'review_pending'
  | 'review_approved'
  | 'review_rejected'
  | 'review_flagged'

export async function writeAudit(
  payload: Payload,
  args: {
    actor?: { id?: any } | null
    action: AuditAction
    resource: string
    resourceId?: string | number
    oldValue?: unknown
    newValue?: unknown
    req?: any
  },
) {
  try {
    await payload.create({
      collection: 'audit-logs' as any,
      data: {
        actor: args.actor?.id ?? undefined,
        action: args.action,
        resource: args.resource,
        resourceId: args.resourceId != null ? String(args.resourceId) : undefined,
        oldValue: args.oldValue !== undefined ? (redact(args.oldValue) as any) : undefined,
        newValue: args.newValue !== undefined ? (redact(args.newValue) as any) : undefined,
        ip: args.req?.headers?.get?.('x-forwarded-for')?.split(',')[0]?.trim()
          ?? args.req?.headers?.get?.('x-real-ip')
          ?? undefined,
        userAgent: args.req?.headers?.get?.('user-agent') ?? undefined,
      } as any,
      overrideAccess: true,
    })
  } catch (err) {
    // Auditing must never break the primary operation.
    console.error('[audit] failed to write entry:', (err as Error)?.message)
  }
}
