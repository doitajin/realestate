import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { ReviewsQueue } from '@/components/admin/ReviewsQueue'

export const dynamic = 'force-dynamic'

const REVIEW_STATUSES = ['pending', 'approved', 'rejected', 'flagged'] as const
type ReviewStatus = (typeof REVIEW_STATUSES)[number]

const PAGE_SIZE = 20

async function requireAdmin(payload: any) {
  const token = (await cookies()).get('payload-token')?.value
  const authHeaders = new Headers()
  if (token) authHeaders.set('Cookie', `payload-token=${token}`)
  const { user } = await authenticate(payload, authHeaders as any)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    throw new Error('Not authorized.')
  }
  return user
}

async function moderateReview(id: number, status: ReviewStatus, note?: string): Promise<void> {
  'use server'
  const payload = await getPayload({ config: await config })
  const user = await requireAdmin(payload)
  if (!REVIEW_STATUSES.includes(status) || !Number.isFinite(id)) throw new Error('Invalid request')
  await payload.update({
    collection: 'reviews',
    id,
    data: { status, moderationNote: note?.trim() || undefined },
    overrideAccess: true,
    user,
  })
}

async function bulkModerate(ids: number[], status: ReviewStatus): Promise<void> {
  'use server'
  const payload = await getPayload({ config: await config })
  const user = await requireAdmin(payload)
  if (!REVIEW_STATUSES.includes(status) || ids.length === 0) throw new Error('Invalid request')
  await Promise.all(
    ids.map((id) =>
      payload.update({
        collection: 'reviews',
        id,
        data: { status },
        overrideAccess: true,
        user,
      }),
    ),
  )
}

export default async function ReviewsModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  const mfaCookie = (await headers()).get('cookie')?.match(/mfa_verified=([^;]+)/)?.[1]
  if (user.mfaEnabled && mfaCookie !== String(user.id)) redirect(lpath('/dashboard/mfa'))

  const sp = await searchParams
  const requestedStatus = sp.status
  const activeStatus =
    requestedStatus && REVIEW_STATUSES.includes(requestedStatus as ReviewStatus)
      ? (requestedStatus as ReviewStatus)
      : 'pending'
  const page = Math.max(1, Number(sp.page) || 1)

  const where = { status: { equals: activeStatus } }

  const [list, counts] = await Promise.all([
    payload.find({
      collection: 'reviews',
      where,
      limit: PAGE_SIZE,
      page,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
      locale: locale as any,
    }),
    Promise.all(
      REVIEW_STATUSES.map((s) =>
        payload
          .count({ collection: 'reviews', where: { status: { equals: s } }, overrideAccess: true })
          .then((r) => ({ status: s, total: r.totalDocs })),
      ),
    ),
  ])

  const countMap = Object.fromEntries(counts.map((c) => [c.status, c.total])) as Record<string, number>

  return (
    <div className="dash-content">
      <PageHeader
        title="Review Moderation"
        description="Approve, reject or flag customer reviews. Approved reviews are published and roll up into the target's rating."
      />

      <StatGrid>
        <StatCard label="Pending" value={countMap.pending ?? 0} accent="warn" />
        <StatCard label="Approved" value={countMap.approved ?? 0} accent="info" />
        <StatCard label="Rejected" value={countMap.rejected ?? 0} accent="danger" />
        <StatCard label="Flagged" value={countMap.flagged ?? 0} accent="alert" />
      </StatGrid>

      {/* Status filter */}
      <div className="tabs tabs-boxed bg-base-200/60 w-fit">
        {REVIEW_STATUSES.map((s) => (
          <a
            key={s}
            href={`/dashboard/admin/reviews?status=${s}`}
            className={`tab capitalize ${activeStatus === s ? 'tab-active' : ''}`}
          >
            {s}
            <span className="ml-1.5 rounded-full bg-base-300 px-1.5 text-xs">{countMap[s] ?? 0}</span>
          </a>
        ))}
      </div>

      {list.docs.length === 0 ? (
        <div className="rounded-box border border-base-300 bg-base-100 p-10 text-center text-base-content/60">
          No {activeStatus} reviews.
        </div>
      ) : (
        <ReviewsQueue
          reviews={list.docs}
          counts={countMap}
          activeStatus={activeStatus}
          page={page}
          totalPages={list.totalPages}
          totalDocs={list.totalDocs}
          onModerate={moderateReview}
          onBulk={bulkModerate}
        />
      )}
    </div>
  )
}
