import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export default async function AgentCustomersPage() {
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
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
        .findByID({ collection: 'users', id: cid, depth: 0, user })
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
        title="My Clients"
        description="Clients and contacts connected to your active leads and viewings"
        actions={
          <ExportBar
            filename="my-clients-export"
            title={`${brand} — My Clients`}
            rows={enriched.map((c: any) => ({
              name: c.name || 'Anonymous Customer',
              email: c.email ?? '—',
              phone: c.phone ?? '—',
              enquiriesCount: c._leads,
              propertiesCount: c._props,
              latestMessage: c._lastMsg ?? '',
            }))}
            columns={[
              { header: 'Customer Name', key: 'name' },
              { header: 'Email', key: 'email' },
              { header: 'Phone', key: 'phone' },
              { header: 'Enquiries Count', key: 'enquiriesCount' },
              { header: 'Properties Count', key: 'propertiesCount' },
              { header: 'Latest Message / Notes', key: 'latestMessage' },
            ]}
          />
        }
      />

      {enriched.length === 0 ? (
        <EmptyState
          title="No connected clients"
          description="When customers send enquiries on your listings, they will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Contact Details</th>
                <th>Enquiries</th>
                <th>Interested Properties</th>
                <th>Latest Message / Notes</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((c: any) => (
                <tr key={c.id} className="border-b border-base-300">
                  <td>
                    <div className="font-semibold text-base-content">{c.name || 'Anonymous Customer'}</div>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">{c.email ?? '—'}</div>
                    {c.phone && <div className="text-sm text-base-content/70">{c.phone}</div>}
                  </td>
                  <td>
                    <span className="badge badge-primary badge-sm">{c._leads} leads</span>
                  </td>
                  <td>
                    <span className="font-semibold text-base-content">{c._props} properties</span>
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
                        Email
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
