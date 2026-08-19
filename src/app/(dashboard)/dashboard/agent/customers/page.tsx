import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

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
      <h1>Customers</h1>
      <p className="muted">Customers connected to your assigned leads.</p>

      {enriched.length === 0 ? (
        <p className="muted mt-4">No customers yet.</p>
      ) : (
        <ul className="simple-list card bg-base-100 shadow-sm p-4 divide-y mt-4">
          {enriched.map((c: any) => (
            <li key={c.id} className="py-3">
              <div className="font-semibold">{c.name}</div>
              <div className="muted text-sm">
                {c.email ?? '—'} {c.phone ? `· ${c.phone}` : ''}
              </div>
              <div className="muted text-sm">
                Leads: {c._leads} · Interested properties: {c._props}
              </div>
              {c._lastMsg ? <div className="muted text-sm">Latest: {c._lastMsg}</div> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
