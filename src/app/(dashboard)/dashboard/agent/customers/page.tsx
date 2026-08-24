import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'

export const dynamic = 'force-dynamic'

export default async function AgentCustomersPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  // Customers connected to this agent's leads.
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

  // Attach aggregate counts derived from this agent's leads.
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

  return (
    <div className="dashboard">
      <PageHeader
        title="My Clients"
        description="Clients and contacts connected to your active leads and viewings"
        actions={
          <ExportBar
            filename="my-clients-export"
            title="RealEstate.om — My Clients"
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
        <div className="table-responsive">
          <table className="dashboard-data-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Contact Details</th>
                <th>Enquiries</th>
                <th>Interested Properties</th>
                <th>Latest Message / Notes</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((c: any) => (
                <tr key={c.id}>
                  <td>
                    <div className="table-cell-title">{c.name || 'Anonymous Customer'}</div>
                  </td>
                  <td>
                    <div style={{ color: '#0f172a', fontWeight: 500 }}>{c.email ?? '—'}</div>
                    {c.phone && <div className="table-cell-sub">{c.phone}</div>}
                  </td>
                  <td>
                    <span className="badge badge-primary">{c._leads} leads</span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{c._props} properties</span>
                  </td>
                  <td style={{ maxWidth: '280px' }}>
                    {c._lastMsg ? (
                      <div className="table-cell-sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        &ldquo;{c._lastMsg}&rdquo;
                      </div>
                    ) : (
                      <span className="table-cell-muted">—</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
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

