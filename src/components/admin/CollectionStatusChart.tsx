'use client'

import { useEffect, useMemo, useState } from 'react'
import { useConfig, useTranslation, ShimmerEffect } from '@payloadcms/ui'
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

/**
 * Distribution chart rendered under a collection's list table
 * (`admin.components.afterList`).
 *
 * - `collectionSlug` is injected automatically by Payload's list view.
 * - `fieldName` / `title` come from `clientProps` in the collection config.
 *
 * Styling uses Payload theme variables (not daisyUI — the dashboard stylesheet
 * is not loaded inside `/admin`), so it follows the CMS light/dark theme.
 */

const NEUTRALS = [
  '#64748b',
  '#94a3b8',
  '#cbd5e1',
  '#475569',
  '#b6c2d1',
  '#334155',
  '#dbe2ea',
  '#7c8899',
]

function flattenFields(fields: any[]): any[] {
  const out: any[] = []
  for (const f of fields) {
    if (!f) continue
    if (f.type === 'tabs' && f.tabs) {
      for (const tab of f.tabs) {
        if (tab.fields) out.push(...flattenFields(tab.fields))
      }
    } else if (f.fields && (f.type === 'row' || f.type === 'collapsible' || f.type === 'group')) {
      out.push(...flattenFields(f.fields))
    } else {
      out.push(f)
    }
  }
  return out
}

/** `pending_review` -> `Pending Review`, `super_admin` -> `Super Admin`. */
export function titleCase(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** One COUNT query per option; the number of options is small and bounded. */
async function fetchCounts({
  api,
  slug,
  fieldName,
  options,
  signal,
}: {
  api: string
  slug: string
  fieldName: string
  options: { label: string; value: string }[]
  signal: AbortSignal
}): Promise<{ label: string; value: number }[]> {
  const results = await Promise.all(
    options.map(async (opt) => {
      const url = `${api}/${slug}/count?where[${fieldName}][equals]=${encodeURIComponent(opt.value)}`
      try {
        const res = await fetch(url, { credentials: 'include', signal })
        const json = await res.json()
        return { label: opt.label, value: json?.totalDocs || 0 }
      } catch {
        return { label: opt.label, value: 0 }
      }
    }),
  )
  return results.filter((r) => r.value > 0).sort((a, b) => b.value - a.value)
}

function optionLabel(option: any, locale?: string): { label: string; value: string } {
  if (typeof option === 'string') return { label: titleCase(option), value: option }
  const raw = option.label
  const label =
    raw && typeof raw === 'object'
      ? (raw[locale ?? 'en'] ?? raw.en ?? Object.values(raw)[0])
      : raw
  return { label: typeof label === 'string' ? label : titleCase(String(option.value)), value: option.value }
}

export function CollectionStatusChart({
  collectionSlug,
  fieldName = 'status',
  title,
}: {
  collectionSlug?: string
  fieldName?: string
  title?: string
}) {
  const { config } = useConfig()
  const { i18n } = useTranslation()
  // `null` = still loading, `[]` = loaded but nothing to show.
  const [points, setPoints] = useState<{ label: string; value: number }[] | null>(null)

  const collection = useMemo(
    () => (config.collections as any[])?.find((c: any) => c.slug === collectionSlug),
    [config.collections, collectionSlug],
  )

  const field = useMemo(() => {
    if (!collection?.fields) return undefined
    return flattenFields(collection.fields).find(
      (f: any) => f.name === fieldName && f.type === 'select',
    )
  }, [collection, fieldName])

  const locale = typeof i18n?.language === 'string' ? i18n.language : 'en'

  const options = useMemo(() => {
    if (!field?.options) return []
    return field.options.map((o: any) => optionLabel(o, locale))
  }, [field, locale])

  useEffect(() => {
    if (!collectionSlug || !options.length) return

    const ctrl = new AbortController()
    let cancelled = false

    // No setState runs synchronously in the effect body — it awaits first.
    void (async () => {
      const results = await fetchCounts({
        api: config.routes.api,
        slug: collectionSlug,
        fieldName,
        options,
        signal: ctrl.signal,
      })
      if (!cancelled) setPoints(results)
    })()

    return () => {
      cancelled = true
      ctrl.abort()
    }
  }, [collectionSlug, fieldName, options, config.routes.api])

  const total = (points ?? []).reduce((s, p) => s + p.value, 0)

  // Nothing to show (no select field configured) — render nothing at all so the
  // list view is not cluttered with an empty card.
  if (!options.length) return null

  if (points === null) {
    // Mirrors the loaded card's geometry (title row + 220px chart) so the list
    // view does not jump when the counts arrive. Payload theme vars, not
    // daisyUI — this renders inside /admin, where the dashboard sheet is absent.
    return (
      <div
        style={{
          background: 'var(--theme-elevation-0)',
          border: '1px solid var(--theme-border-color)',
          borderRadius: 4,
          padding: '1rem',
          marginTop: '1rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: '0.5rem',
          }}
        >
          <ShimmerEffect height={14} width={160} />
          <ShimmerEffect height={12} width={64} />
        </div>
        <ShimmerEffect height={220} />
      </div>
    )
  }

  if (points.length === 0) {
    return (
      <div
        style={{
          background: 'var(--theme-elevation-0)',
          border: '1px solid var(--theme-border-color)',
          borderRadius: 4,
          padding: '0.75rem 1rem',
          marginTop: '1rem',
          fontSize: 12,
          color: 'var(--theme-elevation-600)',
        }}
      >
        No data to display yet.
      </div>
    )
  }

  return (
    <div
      style={{
        background: 'var(--theme-elevation-0)',
        border: '1px solid var(--theme-border-color)',
        borderRadius: 4,
        padding: '1rem',
        marginTop: '1rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: '0.5rem',
        }}
      >
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--theme-text)' }}>
          {title ?? `${titleCase(fieldName)} distribution`}
        </h3>
        <span style={{ fontSize: 12, color: 'var(--theme-elevation-600)' }}>
          {total.toLocaleString()} total
        </span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={points}
            dataKey="value"
            nameKey="label"
            innerRadius="55%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="none"
          >
            {points.map((_, i) => (
              <Cell key={i} fill={NEUTRALS[i % NEUTRALS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'var(--theme-elevation-0)',
              border: '1px solid var(--theme-border-color)',
              borderRadius: 4,
              color: 'var(--theme-text)',
              fontSize: 12,
            }}
            itemStyle={{ color: 'var(--theme-text)', fontSize: 12 }}
            labelStyle={{ color: 'var(--theme-text)', fontSize: 12 }}
            formatter={((v: number, name: any) => [
              `${v} (${total ? Math.round((v / total) * 100) : 0}%)`,
              name as string,
            ]) as any}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: 'var(--theme-elevation-600)' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export default CollectionStatusChart
