import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

/** Grace period before the retention job erases the record. */
export const DELETION_GRACE_DAYS = 30

/**
 * Data subject erasure request (Oman PDPL right to deletion).
 *
 * The account is deactivated immediately so no further processing happens, and
 * `deletionRequestedAt` schedules the permanent erase
 * (`scripts/retention-cleanup.ts`) after a 30-day grace period.
 *
 * Records we are legally required to keep (enquiries, viewing requests) are
 * anonymised by that job rather than dropped.
 */
export const POST = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const id = Number(user.id)
  const now = new Date()

  try {
    const profile = await payload.findByID({
      collection: 'users',
      id,
      depth: 0,
      overrideAccess: true,
    })

    // Refuse to erase privileged accounts through the self-service path — an
    // admin/super_admin must be off-boarded by another admin so the audit trail
    // and assigned records stay intact.
    if (profile?.role && profile.role !== 'customer') {
      return NextResponse.json(
        { error: 'Staff accounts must be erased by an administrator.' },
        { status: 403 },
      )
    }

    await payload.update({
      collection: 'users',
      id,
      overrideAccess: true,
      data: {
        status: 'disabled',
        sessions: [],
        deletionRequestedAt: now.toISOString(),
      } as any,
    })

    const request = await payload.create({
      collection: 'data-subject-requests',
      overrideAccess: true,
      data: {
        subject: id,
        email: profile?.email,
        type: 'deletion',
        status: 'in_progress',
        channel: 'self_service',
        details: 'Self-service account deletion from the customer dashboard.',
        outcome: `Account deactivated; permanent erase scheduled ${DELETION_GRACE_DAYS} days from ${now
          .toISOString()
          .slice(0, 10)}.`,
      } as any,
    })

    const res = NextResponse.json(
      {
        ok: true,
        reference: request.reference,
        deletionRequestedAt: now.toISOString(),
        graceDays: DELETION_GRACE_DAYS,
      },
      { status: 200 },
    )
    res.cookies.delete('payload-token')
    res.cookies.delete('mfa_verified')
    res.cookies.delete('mfa_enrollment')
    return res
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not process the deletion request.' },
      { status: 500 },
    )
  }
}
