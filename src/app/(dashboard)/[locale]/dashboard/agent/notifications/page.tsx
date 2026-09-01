import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { MarkAllReadButton } from '@/components/MarkAllReadButton'
import { Pagination } from '@/components/Pagination'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

export default async function AgentNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const result = await payload
    .find({
      collection: 'notifications',
      where: { user: { equals: user.id } },
      sort: '-createdAt',
      limit: PAGE_SIZE,
      page,
      depth: 0,
      user,
    })
    .catch(() => ({ docs: [] as any[], totalPages: 0, page: 1 }))

  const notes: any[] = result.docs

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-base-content">Notifications</h1>
        {notes.length > 0 && <MarkAllReadButton />}
      </div>

      {notes.length === 0 ? (
        <p className="text-base-content/70">You have no notifications.</p>
      ) : (
        <ul className="list bg-base-100 rounded-box shadow-sm">
          {notes.map((n: any) => {
            const read = Boolean(n.readAt)
            return (
              <li
                key={n.id}
                className={`list-row ${read ? 'opacity-60' : ''}`}
              >
                <div className="min-w-0">
                  <strong className="text-base-content">{n.title}</strong>
                  {n.message ? <div className="text-sm text-base-content/70">{n.message}</div> : null}
                </div>
                {n.link ? (
                  <Link href={n.link} className="btn btn-ghost btn-sm">
                    View
                  </Link>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages ?? 1}
          basePath="/dashboard/agent/notifications"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
