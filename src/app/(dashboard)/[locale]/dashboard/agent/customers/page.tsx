import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export default async function AgentCustomersPage() {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const leads = await payload
    .find({
      collection: 'enquiries',
      where: { assignedAgent: { equals: user.id } },
      limit: 500,
      depth: 1,
      user,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[] }))

  const customerIds = new Set<number>()
  for (const l of leads.docs) {
    const cid = l.customer?.id ?? (typeof l.customer === 'number' ? l.customer : null)
    if (cid) customerIds.add(Number(cid))
  }

  const customers = await Promise.all(
    Array.from(customerIds).map((cid) =>
      payload
        .findByID({ collection: 'users', id: cid, depth: 0, user, locale: locale as any })
        .catch(() => null),
    ),
  ).then((arr) => arr.filter(Boolean))

  const enriched = customers.map((c: any) => {
    const myLeads = leads.docs.filter((l: any) => Number(l.customer?.id ?? l.customer) === Number(c.id))
    const props = new Set(myLeads.map((l: any) => l.property?.id ?? l.property).filter(Boolean))
    return {
      ...c,
      _leads: myLeads.length,
      _props: props.size,
      _lastMsg: myLeads[0]?.message ?? '',
    }
  })

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('agent.customersTitle')}
        description={t('agent.customersSubtitle')}
        actions={
          <ExportBar
            filename="my-clients-export"
            title={`${brand} — ${t('agent.customersTitle')}`}
            rows={enriched.map((c: any) => ({
              name: c.name || t('forms.anonymousCustomer', { defaultValue: 'Anonymous customer' }),
              email: c.email ?? '—',
              phone: c.phone ?? '—',
              enquiriesCount: c._leads,
              propertiesCount: c._props,
              latestMessage: c._lastMsg ?? '',
            }))}
            columns={[
              { header: t('forms.customerName', { defaultValue: 'Customer name' }), key: 'name' },
              { header: t('auth.email', { defaultValue: 'Email' }), key: 'email' },
              { header: t('auth.phone', { defaultValue: 'Phone' }), key: 'phone' },
              { header: t('forms.enquiriesCount', { defaultValue: 'Enquiries count' }), key: 'enquiriesCount' },
              { header: t('forms.propertiesCount', { defaultValue: 'Properties count' }), key: 'propertiesCount' },
              { header: t('forms.latestMessage', { defaultValue: 'Latest message / notes' }), key: 'latestMessage' },
            ]}
          />
        }
      />

      {enriched.length === 0 ? (
        <EmptyState
          title={t('agent.noCustomers')}
          description={t('agent.customersEmpty', { defaultValue: 'When customers send enquiries on your listings, they will appear here.' })}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>{t('forms.customerName', { defaultValue: 'Customer name' })}</th>
                <th>{t('forms.contactDetails', { defaultValue: 'Contact details' })}</th>
                <th>{t('forms.enquiries', { defaultValue: 'Enquiries' })}</th>
                <th>{t('forms.interestedProperties', { defaultValue: 'Interested properties' })}</th>
                <th>{t('forms.latestMessage', { defaultValue: 'Latest message / notes' })}</th>
                <th className="text-right">{t('common.viewAll')}</th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((c: any) => (
                <tr key={c.id} className="border-b border-base-300">
                  <td>
                    <div className="font-semibold text-base-content">{c.name || t('forms.anonymousCustomer', { defaultValue: 'Anonymous customer' })}</div>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">{c.email ?? '—'}</div>
                    {c.phone && <div className="text-sm text-base-content/70">{c.phone}</div>}
                  </td>
                  <td>
                    <span className="badge badge-primary badge-sm">{c._leads} {t('forms.leads', { defaultValue: 'leads' })}</span>
                  </td>
                  <td>
                    <span className="font-semibold text-base-content">{c._props} {t('forms.properties', { defaultValue: 'properties' })}</span>
                  </td>
                  <td className="max-w-[280px]">
                    {c._lastMsg ? (
                      <div className="truncate text-sm text-base-content/70">&ldquo;{c._lastMsg}&rdquo;</div>
                    ) : (
                      <span className="text-base-content/50">—</span>
                    )}
                  </td>
                  <td className="text-right">
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="btn btn-ghost btn-sm">
                        {t('auth.email', { defaultValue: 'Email' })}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
