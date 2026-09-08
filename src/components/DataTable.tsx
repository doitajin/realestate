// Server-rendered, server-paginated data table.
//
// Renders a <table> from a `ColumnDef<T>[]` definition (see `@/lib/dataTable`).
// Because the data is server-paginated, this is intentionally NOT a client-side
// table library: sorting is done by toggling `?sort=` URL params that the page
// passes straight into Payload's `find({ sort })`. The same column definition
// also drives the export (see `toExportColumns` / `toExportRows`).

import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ColumnDef } from '@/lib/dataTable'

type SortConfig = {
  basePath: string
  /** Current search params (without `sort`, which this component manages). */
  params: Record<string, string>
  /** Currently active sort, e.g. '-createdAt' or 'name'. */
  current?: string
}

type Props<T> = {
  docs: T[]
  columns: ColumnDef<T>[]
  locale: string
  rowKey: (row: T) => string | number
  /** Enables sortable column headers. */
  sort?: SortConfig
}

export function DataTable<T>({ docs, columns, locale, rowKey, sort }: Props<T>) {
  const buildSortUrl = (sortKey: string) => {
    const sp = new URLSearchParams(sort?.params ?? {})
    const asc = sortKey.replace(/^-/, '')
    const current = sort?.current || ''
    const next = current === `-${asc}` ? asc : `-${asc}`
    sp.set('sort', next)
    return `${sort?.basePath}?${sp.toString()}`
  }

  const sortIndicator = (sortKey?: string): string => {
    if (!sort || !sortKey) return ''
    const asc = sortKey.replace(/^-/, '')
    if (sort.current === `-${asc}`) return ' ↓'
    if (sort.current === asc) return ' ↑'
    return ''
  }

  const alignCls = (a?: 'left' | 'center' | 'right') =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : ''

  return (
    <div className="overflow-x-auto rounded-box border border-base-300">
      <table className="table">
        <thead>
          <tr>
            {columns.map((c, i) => {
              if (c.hidden) return null
              const headerNode = c.sortKey ? (
                <Link href={buildSortUrl(c.sortKey)} className="link link-hover font-semibold">
                  {c.header}
                  {sortIndicator(c.sortKey)}
                </Link>
              ) : (
                c.header
              )
              return (
                <th key={c.id ?? i} className={alignCls(c.align)}>
                  {headerNode}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {docs.map((row) => (
            <tr key={rowKey(row)} className="border-b border-base-300">
              {columns.map((c, i) => {
                if (c.hidden) return null
                return (
                  <td key={c.id ?? i} className={alignCls(c.align)}>
                    {c.cell ? c.cell(row, { locale }) : null}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
