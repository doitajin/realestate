import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { TemplatePreview } from '@/components/TemplatePreview'

export const dynamic = 'force-dynamic'

export default async function NotificationTemplatesPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect('/dashboard')

  const templates = await payload
    .find({
      collection: 'notification-templates',
      limit: 200,
      sort: 'category',
      depth: 0,
      overrideAccess: true,
    })
    .then((r) => r.docs)
    .catch(() => [] as any[])

  return (
    <div className="dashboard">
      <PageHeader
        title="Notification Templates"
        description="Manage automated email & in-app notification templates. Edit the source templates in the CMS; preview token substitution here."
        actions={
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <a
              href="/admin/collections/notification-templates"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm"
            >
              ✎ Edit Templates in CMS ↗
            </a>
            <a href="/dashboard/admin" className="btn btn-ghost btn-sm">
              ← Control Center
            </a>
          </div>
        }
      />

      <section className="dashboard-section">
        <div className="section-head">
          <h2>Templates ({templates.length})</h2>
          <span className="badge badge-info">Tokens use {'{{variable}}'} syntax</span>
        </div>

        {templates.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            No templates yet. Create one in the{' '}
            <a href="/admin/collections/notification-templates" target="_blank" rel="noreferrer">
              CMS collection
            </a>
            .
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '1rem',
            }}
          >
            {templates.map((t: any) => (
              <TemplatePreview
                key={t.id}
                template={{
                  id: t.id,
                  key: t.key,
                  name: t.name,
                  category: t.category,
                  channel: t.channel,
                  enabled: !!t.enabled,
                  subject: t.subject,
                  body: t.body,
                  variables: Array.isArray(t.variables) ? t.variables : [],
                  sampleData:
                    typeof t.sampleData === 'string'
                      ? safeParse(t.sampleData)
                      : t.sampleData,
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function safeParse(s: string): Record<string, any> {
  try {
    return JSON.parse(s)
  } catch {
    return {}
  }
}
