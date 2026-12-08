import type { Payload } from 'payload'
import { relationshipId } from '@/lib/documentAccess'

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

export const DEFAULT_SLOT_HOURS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
]

export type SlotStatus = {
  time: string
  available: boolean
  reason?: 'past' | 'outside_hours' | 'blocked' | 'booked'
}

function parseHHMM(raw: unknown): number | null {
  if (typeof raw !== 'string') return null
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h < 0 || h > 23 || min < 0 || min > 59) return null
  return h * 60 + min
}

function toDayName(dateStr: string): string | null {
  const d = new Date(`${dateStr}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return null
  return WEEKDAYS[d.getUTCDay()] ?? null
}

function isBlockedAt(slotTime: Date, blockedDocs: any[]): boolean {
  const ts = slotTime.getTime()
  const slotDateStr = slotTime.toISOString().slice(0, 10)
  for (const b of blockedDocs) {
    if (b.enabled === false) continue
    const startRaw = b.blockStart ? new Date(b.blockStart) : null
    const endRaw = b.blockEnd ? new Date(b.blockEnd) : null
    if (!startRaw || Number.isNaN(startRaw.getTime())) continue
    const startTs = startRaw.getTime()
    // If blockEnd is missing or same day-only string, block through the end of that UTC day.
    let endTs = endRaw && !Number.isNaN(endRaw.getTime()) ? endRaw.getTime() : startTs + 86_400_000 - 1
    if (
      typeof b.blockEnd === 'string' &&
      b.blockEnd.endsWith('T00:00:00.000Z')
    ) {
      endTs = new Date(b.blockEnd).getTime() + 86_400_000 - 1
    }
    if (ts >= startTs && ts <= endTs) return true
    if (
      typeof b.blockStart === 'string' &&
      b.blockStart.slice(0, 10) === slotDateStr &&
      !b.blockEnd
    ) {
      return true
    }
  }
  return false
}

export async function getViewingSlotsForDate(args: {
  payload: Payload
  propertyId: number
  date: string
  excludeViewingId?: number
}): Promise<{ slots: SlotStatus[]; agentId: number | null; propertyFound: boolean }> {
  const { payload, propertyId, date, excludeViewingId } = args
  const dayName = toDayName(date)
  if (!dayName) {
    return { slots: [], agentId: null, propertyFound: false }
  }

  const prop = await payload
    .findByID({ collection: 'properties', id: propertyId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!prop) {
    return { slots: [], agentId: null, propertyFound: false }
  }

  const rawAgent = relationshipId((prop as any).assignedAgent)
  const agentId = rawAgent !== null && !Number.isNaN(Number(rawAgent)) ? Number(rawAgent) : null

  const startOfDay = new Date(`${date}T00:00:00`)
  const endOfDay = new Date(startOfDay)
  endOfDay.setDate(endOfDay.getDate() + 1)

  const [availabilityRes, bookingsRes] = await Promise.all([
    agentId
      ? payload
          .find({
            collection: 'agent-availability',
            where: {
              and: [{ agent: { equals: agentId } }, { enabled: { not_equals: false } }],
            },
            limit: 100,
            depth: 0,
            overrideAccess: true,
          })
          .catch(() => ({ docs: [] as any[] }))
      : Promise.resolve({ docs: [] as any[] }),
    payload
      .find({
        collection: 'viewing-requests',
        where: {
          and: [
            agentId
              ? {
                  or: [
                    { property: { equals: propertyId } },
                    { assignedAgent: { equals: agentId } },
                  ],
                }
              : { property: { equals: propertyId } },
            ...(excludeViewingId ? [{ id: { not_equals: excludeViewingId } }] : []),
            { requestedDate: { greater_than_equal: startOfDay.toISOString() } },
            { requestedDate: { less_than: endOfDay.toISOString() } },
            { status: { not_in: ['cancelled', 'completed', 'no_show'] } },
          ],
        },
        limit: 50,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const recurringAll = availabilityRes.docs.filter((d: any) => d.kind === 'recurring')
  const recurringToday = recurringAll.filter((d: any) => d.dayOfWeek === dayName)
  const blockedDocs = availabilityRes.docs.filter((d: any) => d.kind === 'blocked')
  const hasExplicitSchedule = recurringAll.length > 0

  const bookedTimestamps = bookingsRes.docs
    .map((b: any) => new Date(b.requestedDate).getTime())
    .filter((t) => Number.isFinite(t))

  const now = Date.now()
  const slots: SlotStatus[] = DEFAULT_SLOT_HOURS.map((time) => {
    const slotDt = new Date(`${date}T${time}:00`)
    const slotTs = slotDt.getTime()
    if (Number.isNaN(slotTs) || slotTs <= now) {
      return { time, available: false, reason: 'past' }
    }

    if (hasExplicitSchedule) {
      const mins = parseHHMM(time) ?? 0
      const withinRecurring = recurringToday.some((r: any) => {
        const s = parseHHMM(r.startTime)
        const e = parseHHMM(r.endTime)
        if (s === null || e === null) return false
        return mins >= s && mins < e
      })
      if (!withinRecurring) {
        return { time, available: false, reason: 'outside_hours' }
      }
    }

    if (isBlockedAt(slotDt, blockedDocs)) {
      return { time, available: false, reason: 'blocked' }
    }

    const hasConflict = bookedTimestamps.some((bookedTs) => Math.abs(bookedTs - slotTs) < 59 * 60 * 1000)
    if (hasConflict) {
      return { time, available: false, reason: 'booked' }
    }

    return { time, available: true }
  })

  return { slots, agentId, propertyFound: true }
}

export async function validateViewingSlot(args: {
  payload: Payload
  propertyId: number
  date: string
  time: string
  excludeViewingId?: number
}): Promise<{ ok: true; requestedDate: Date; agentId: number | null } | { ok: false; status: number; error: string }> {
  const { payload, propertyId, date, time, excludeViewingId } = args
  const normalizedTime = (time || '10:00').trim()
  const requestedDate = new Date(`${date}T${normalizedTime}:00`)
  if (Number.isNaN(requestedDate.getTime())) {
    return { ok: false, status: 400, error: 'Invalid date.' }
  }
  if (requestedDate.getTime() <= Date.now()) {
    return { ok: false, status: 400, error: 'Viewing date must be in the future.' }
  }

  const { slots, agentId, propertyFound } = await getViewingSlotsForDate({
    payload,
    propertyId,
    date,
    excludeViewingId,
  })
  if (!propertyFound) {
    return { ok: false, status: 404, error: 'Property not found.' }
  }

  const mins = parseHHMM(normalizedTime)
  if (mins === null) {
    return { ok: false, status: 400, error: 'Invalid time.' }
  }

  // Check matching default slot if present, or evaluate dynamically against schedule + bookings
  const matched = slots.find((s) => s.time === normalizedTime)
  if (matched && !matched.available) {
    if (matched.reason === 'booked') {
      return { ok: false, status: 409, error: 'This viewing time slot is already booked.' }
    }
    if (matched.reason === 'blocked') {
      return { ok: false, status: 409, error: 'The assigned agent is unavailable at this date and time.' }
    }
    if (matched.reason === 'outside_hours') {
      return { ok: false, status: 422, error: 'Requested time is outside the agent’s recurring viewing hours.' }
    }
    return { ok: false, status: 400, error: 'Viewing date must be in the future.' }
  }

  // Also guard custom off-hour minutes against recurring / blocked / conflicting bookings
  if (!matched) {
    const startOfDay = new Date(`${date}T00:00:00`)
    const endOfDay = new Date(startOfDay)
    endOfDay.setDate(endOfDay.getDate() + 1)
    const dayName = toDayName(date)

    if (agentId) {
      const avail = await payload
        .find({
          collection: 'agent-availability',
          where: { and: [{ agent: { equals: agentId } }, { enabled: { not_equals: false } }] },
          limit: 100,
          depth: 0,
          overrideAccess: true,
        })
        .catch(() => ({ docs: [] as any[] }))
      const recurringAll = avail.docs.filter((d: any) => d.kind === 'recurring')
      if (recurringAll.length > 0) {
        const within = recurringAll.some((r: any) => {
          if (r.dayOfWeek !== dayName) return false
          const s = parseHHMM(r.startTime)
          const e = parseHHMM(r.endTime)
          return s !== null && e !== null && mins >= s && mins < e
        })
        if (!within) {
          return { ok: false, status: 422, error: 'Requested time is outside the agent’s recurring viewing hours.' }
        }
      }
      const blockedDocs = avail.docs.filter((d: any) => d.kind === 'blocked')
      if (isBlockedAt(requestedDate, blockedDocs)) {
        return { ok: false, status: 409, error: 'The assigned agent is unavailable at this date and time.' }
      }
    }

    const windowStart = new Date(requestedDate.getTime() - 59 * 60 * 1000).toISOString()
    const windowEnd = new Date(requestedDate.getTime() + 59 * 60 * 1000).toISOString()
    const conflict = await payload.find({
      collection: 'viewing-requests',
      where: {
        and: [
          agentId
            ? { or: [{ property: { equals: propertyId } }, { assignedAgent: { equals: agentId } }] }
            : { property: { equals: propertyId } },
          ...(excludeViewingId ? [{ id: { not_equals: excludeViewingId } }] : []),
          { requestedDate: { greater_than_equal: windowStart } },
          { requestedDate: { less_than_equal: windowEnd } },
          { status: { not_in: ['cancelled', 'completed', 'no_show'] } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (conflict.totalDocs > 0) {
      return { ok: false, status: 409, error: 'This viewing time slot is already booked.' }
    }
  }

  return { ok: true, requestedDate, agentId }
}
