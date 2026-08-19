import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { MarkAllReadButton } from '@/components/MarkAllReadButton'

export const dynamic = 'force-dynamic'

export default async function AgentNotificationsPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const result = await payload
    .find({
      collection: 'notifications',
      where: { user: { equals: user.id } },
      sort: '-createdAt',
      limit: 50,
      depth: 0,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  const notes: any[] = result.docs

  return (
    <div className="dashboard">
      <div className="section-head">
        <h1>Notifications</h1>
        {notes.length > 0 && <MarkAllReadButton />}
      </div>

      {notes.length === 0 ? (
        <p className="muted">You have no notifications.</p>
      ) : (
        <ul className="simple-list card bg-base-100 shadow-sm p-4 divide-y">
          {notes.map((n: any) => {
            const read = Boolean(n.readAt)
            return (
              <li
                key={n.id}
                className={`notification-row flex items-center justify-between py-3 ${read ? 'opacity-60' : ''}`}
              >
                <div>
                  <strong>{n.title}</strong>
                  {n.message ? <div className="muted">{n.message}</div> : null}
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
    </div>
  )
}
