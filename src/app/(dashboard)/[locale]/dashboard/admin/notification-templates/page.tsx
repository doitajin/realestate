import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { TemplatePreview } from '@/components/TemplatePreview'
import { DEFAULT_NOTIFICATION_TEMPLATES } from '@/lib/notificationTemplates'

export const dynamic = 'force-dynamic'

export default async function NotificationTemplatesPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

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

  // Keys the application actually resolves at send time. Anything else in the
  // collection is inert, so flag it rather than letting an editor wonder why
  // their edits never reach a user.
  const knownKeys = new Set(DEFAULT_NOTIFICATION_TEMPLATES.map((t) => t.key))
  const presentKeys = new Set(templates.map((t: any) => t.key))
  const missing = DEFAULT_NOTIFICATION_TEMPLATES.filter((t) => !presentKeys.has(t.key))

  return (
    <div className="dash-content">
      <PageHeader
        title="Notification Templates"
        description="Manage automated email & in-app notification templates. Edit the source templates in the CMS; preview token substitution here."
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/admin/collections/notification-templates"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm"
            >
              ✎ Edit Templates in CMS ↗
            </a>
            <a href={lpath("/dashboard/admin")} className="btn btn-ghost btn-sm">
              ← Control Center
            </a>
          </div>
        }
      />

      <section>
        <div className="dash-section-head">
          <h2 className="dash-section-title">Templates ({templates.length})</h2>
          <span className="badge text-info">Tokens use {'{{variable}}'} syntax</span>
        </div>

        {missing.length > 0 && (
          <div className="alert alert-warning mb-4 text-sm">
            <span>
              {missing.length} key{missing.length === 1 ? '' : 's'} the app sends has no template
              yet: <span className="font-mono">{missing.map((m) => m.key).join(', ')}</span>. Until
              one is created the built-in text is used.
            </span>
          </div>
        )}

        {templates.length === 0 ? (
          <p className="text-base-content/70">
            No templates yet. Create one in the{' '}
            <a href="/admin/collections/notification-templates" target="_blank" rel="noreferrer">
              CMS collection
            </a>
            .
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                  linked: knownKeys.has(t.key),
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
