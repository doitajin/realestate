import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { Pagination } from '@/components/Pagination'
import { DataTable } from '@/components/DataTable'
import { toExportColumns, toExportRows, type ColumnDef } from '@/lib/dataTable'
import { getSiteBrand } from '@/lib/siteSettings'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25
// Cap on leads scanned to derive customers for an agent. Realistic agent
// portfolios stay well under this; raise if needed.
const LEADS_SCAN_LIMIT = 1000

/**
 * One-line, plain-text summary of a customer's property preferences for the
 * customers table and its CSV/PDF export, e.g. "Buy · 150,000 – 250,000 OMR · Muscat, Salha".
 * Returns null when nothing is set (guests, or customers who skipped the form).
 *
 * `tf` supplies the localized intent/range words (namespace `profile`) so the
 * column reads correctly in Arabic; prices use `formatPrice` (CMS currency).
 */
function describePreferences(c: any, tf: (key: string, values?: any) => string, locale: string): string | null {
  const parts: string[] = []
  if (c.buyRentPreference === 'buy') parts.push(tf('buy'))
  else if (c.buyRentPreference === 'rent') parts.push(tf('rent'))
  else if (c.buyRentPreference === 'either') parts.push(tf('either'))

  const min = c.budgetMin != null ? formatPrice(Number(c.budgetMin), undefined, locale) : null
  const max = c.budgetMax != null ? formatPrice(Number(c.budgetMax), undefined, locale) : null
  if (min && max) parts.push(tf('budgetRange', { min, max }))
  else if (min) parts.push(tf('budgetFrom', { min }))
  else if (max) parts.push(tf('budgetUpTo', { max }))

  const locs: string[] = Array.isArray(c.preferredLocations)
    ? c.preferredLocations.filter((l: unknown) => typeof l === 'string' && !!l.trim())
    : []
  if (locs.length) parts.push(locs.join(', '))

  return parts.length ? parts.join(' · ') : null
}

export default async function AgentCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const locale = await getLocale()
  const [payload, t, tp] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
    // `profile` namespace supplies the preference vocabulary used by
    // `describePreferences` (Buy/Rent/Either, budget ranges).
    getTranslations({ locale, namespace: 'profile' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  // Warm the CMS currency config so `describePreferences` renders budget
  // ranges with the configured symbol/decimals rather than the fallback.
  await loadCurrencyConfig()

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1
  const sortParam = typeof sp.sort === 'string' ? sp.sort : 'name'

  const spStr = Object.fromEntries(
    Object.entries(sp)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => [k, v as string]),
  ) as Record<string, string>
  const sortParams = { ...spStr }
  delete sortParams.sort

  // Fetch this agent's leads (no pagination) to derive their distinct customers.
  const leadsWhere: any = user.role === 'agent' ? { assignedAgent: { equals: user.id } } : {}
  const leadsRes = await payload
    .find({
      collection: 'enquiries',
      where: leadsWhere,
      sort: '-createdAt',
      limit: LEADS_SCAN_LIMIT,
      pagination: false,
      depth: 1,
      user,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[] }))
  const leads = leadsRes.docs

  const customerIds = new Set<number>()
  const guestLeads: any[] = []
  for (const l of leads) {
    const cid = l.customer?.id ?? (typeof l.customer === 'number' ? l.customer : null)
    if (cid) {
      customerIds.add(Number(cid))
    } else if (l.guestEmail || l.guestName) {
      guestLeads.push(l)
    }
  }

  // One batched query for all lead customers (avoids a findByID per customer).
  const customers = customerIds.size
    ? (
        await payload
          .find({
            collection: 'users',
            where: { id: { in: Array.from(customerIds) } },
            limit: customerIds.size,
            depth: 0,
            pagination: false,
            user,
            locale: locale as any,
          })
          .catch(() => ({ docs: [] as any[] }))
      ).docs
    : []

  // Build virtual guest customers keyed by normalized email.
  const guestMap = new Map<string, any>()
  for (const l of guestLeads) {
    const key = (l.guestEmail ?? `guest-${l.id}`).toLowerCase().trim()
    if (!guestMap.has(key)) {
      guestMap.set(key, {
        id: `guest-${l.id}`,
        name: l.guestName ?? t('forms.guest', { defaultValue: 'Guest' }),
        email: l.guestEmail ?? '',
        phone: l.guestPhone ?? '',
        _isGuest: true,
        _leads: [],
        _props: new Set(),
      })
    }
    const g = guestMap.get(key)
    g._leads.push(l)
    if (l.property?.id ?? l.property) g._props.add(l.property?.id ?? l.property)
  }

  const guestCustomers = Array.from(guestMap.values()).map((g) => ({
    ...g,
    _leads: g._leads.length,
    _props: g._props.size,
    _lastMsg: g._leads[0]?.message ?? '',
  }))

  const enrichedAll = [
    ...customers.map((c: any) => {
      const myLeads = leads.filter((l: any) => Number(l.customer?.id ?? l.customer) === Number(c.id))
      const props = new Set(myLeads.map((l: any) => l.property?.id ?? l.property).filter(Boolean))
      return {
        ...c,
        _leads: myLeads.length,
        _props: props.size,
        _lastMsg: myLeads[0]?.message ?? '',
      }
    }),
    ...guestCustomers,
  ]

  // Sort the derived customer list in-memory (data is not a single Payload collection).
  const dir = sortParam.startsWith('-') ? 'desc' : 'asc'
  const field = sortParam.replace(/^[-]/, '')
  enrichedAll.sort((a: any, b: any) => {
    const av = field === 'enquiries' ? a._leads : String(a[field] ?? '')
    const bv = field === 'enquiries' ? b._leads : String(b[field] ?? '')
    const cmp = av < bv ? -1 : av > bv ? 1 : 0
    return dir === 'asc' ? cmp : -cmp
  })

  const totalDocs = enrichedAll.length
  const totalPages = Math.max(1, Math.ceil(totalDocs / PAGE_SIZE))
  const docs = enrichedAll.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  // Single column definition drives both the table and the CSV/PDF export.
  const columns: ColumnDef<any>[] = [
    {
      id: 'name',
      header: t('forms.customerName', { defaultValue: 'Customer name' }),
      sortKey: 'name',
      cell: (c) => (
        <div className="font-semibold text-base-content flex items-center gap-2">
          {c.name || t('forms.anonymousCustomer', { defaultValue: 'Anonymous customer' })}
          {c._isGuest && <span className="badge badge-sm badge-ghost">{t('forms.guest', { defaultValue: 'Guest' })}</span>}
        </div>
      ),
      accessor: (c) => c.name || t('forms.anonymousCustomer', { defaultValue: 'Anonymous customer' }),
    },
    {
      id: 'contact',
      header: t('forms.contactDetails', { defaultValue: 'Contact details' }),
      cell: (c) => (
        <>
          <div className="font-semibold text-base-content">{c.email ?? '—'}</div>
          {c.phone && <div className="dash-list-meta">{c.phone}</div>}
        </>
      ),
      exportValue: (c) => `${c.email ?? '—'}${c.phone ? ` ${c.phone}` : ''}`,
    },
    {
      id: 'email',
      header: t('auth.email', { defaultValue: 'Email' }),
      hidden: true,
      exportValue: (c) => c.email ?? '—',
    },
    {
      id: 'phone',
      header: t('auth.phone', { defaultValue: 'Phone' }),
      hidden: true,
      exportValue: (c) => c.phone ?? '—',
    },
    {
      id: 'enquiries',
      header: t('forms.enquiries', { defaultValue: 'Enquiries' }),
      sortKey: 'enquiries',
      cell: (c) => (
        <span className="badge badge-primary badge-sm">
          {c._leads} {t('forms.leads', { defaultValue: 'leads' })}
        </span>
      ),
      exportValue: (c) => c._leads,
    },
    {
      id: 'properties',
      header: t('forms.interestedProperties', { defaultValue: 'Interested properties' }),
      cell: (c) => <span className="font-semibold text-base-content">{c._props} {t('forms.properties', { defaultValue: 'properties' })}</span>,
      exportValue: (c) => c._props,
    },
    {
      // What the customer is actually looking for, derived from the property
      // preferences on their user record. Lets an agent triage the list without
      // opening each lead. Falls back to an em dash when unset (incl. guests).
      id: 'lookingFor',
      header: t('agent.lookingFor', { defaultValue: 'Looking for' }),
      cell: (c) => {
        const label = describePreferences(c, tp, locale)
        return label ? (
          <span className="text-sm text-base-content">{label}</span>
        ) : (
          <span className="text-base-content/50">—</span>
        )
      },
      exportValue: (c) => describePreferences(c, tp, locale) ?? '',
    },
    {
      id: 'latestMessage',
      header: t('forms.latestMessage', { defaultValue: 'Latest message / notes' }),
      cell: (c) =>
        c._lastMsg ? (
          <div className="max-w-[280px] truncate text-sm text-base-content/70">&ldquo;{c._lastMsg}&rdquo;</div>
        ) : (
          <span className="text-base-content/50">—</span>
        ),
      exportValue: (c) => c._lastMsg ?? '',
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (c) =>
        c.email ? (
          <a href={`mailto:${c.email}`} className="btn btn-ghost btn-sm">
            {t('auth.email', { defaultValue: 'Email' })}
          </a>
        ) : null,
    },
  ]

  return (
    <div className="dash-content">
      <PageHeader
        title={t('agent.customersTitle')}
        description={t('agent.customersSubtitle')}
        actions={
          <ExportBar
            filename="my-clients-export"
            title={`${brand} — ${t('agent.customersTitle')}`}
            rows={toExportRows(enrichedAll, columns)}
            columns={toExportColumns(columns)}
          />
        }
      />

      {totalDocs === 0 ? (
        <EmptyState
          title={t('agent.noCustomers')}
          description={t('agent.customersEmpty', { defaultValue: 'When customers send enquiries on your listings, they will appear here.' })}
        />
      ) : (
        <DataTable
          docs={docs}
          columns={columns}
          locale={locale}
          rowKey={(c) => c.id}
          sort={{ basePath: lpath('/dashboard/agent/customers'), params: sortParams, current: sortParam }}
        />
      )}

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath={lpath('/dashboard/agent/customers')}
          params={spStr}
        />
      </div>
    </div>
  )
}
