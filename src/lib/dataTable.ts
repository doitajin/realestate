// Shared column-definition helpers for server-driven data tables.
//
// A single `ColumnDef<T>[]` is the source of truth for BOTH the rendered
// <table> (consumed by `@/components/DataTable`) and the CSV/PDF export
// (consumed by `@/components/ExportBar` via `toExportColumns` / `toExportRows`).
// Keeping one definition eliminates the duplicate / out-of-sync column lists
// that previously existed between <thead> and the export bar.

import type { ReactNode } from 'react'
import type { ExportColumn } from '@/lib/export'

export type ColumnDef<T> = {
  /** Stable id used as the CSV/PDF key. Auto-derived (`col{n}`) if omitted. */
  id?: string
  /** Header shown in both the table and the exports. */
  header: string
  /** Cell renderer for the table body. Optional for export-only columns. */
  cell?: (row: T, ctx: { locale: string }) => ReactNode
  /** Plain value for CSV/PDF export. Falls back to `accessor`. */
  exportValue?: (row: T) => string | number
  /** Key/accessor into the row for export when `exportValue` is absent. */
  accessor?: string | ((row: T) => string | number)
  /** Payload sort field, e.g. 'createdAt' or '-createdAt'. Enables sortable header. */
  sortKey?: string
  /** Column alignment. */
  align?: 'left' | 'center' | 'right'
  /** Render in export only (not in the table). Useful for split columns (e.g. email/phone). */
  hidden?: boolean
}

/** Derive the `ExportColumn[]` consumed by `ExportBar` from a column definition. */
export function toExportColumns<T>(columns: ColumnDef<T>[]): ExportColumn[] {
  return columns
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.exportValue || c.accessor)
    .map(({ c, i }) => ({
      header: c.header,
      key: c.id ?? `col${i}`,
    }))
}

/** Build the plain row objects consumed by `ExportBar` from raw docs + columns. */
export function toExportRows<T>(docs: T[], columns: ColumnDef<T>[]): Record<string, any>[] {
  const exportCols = columns
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.exportValue || c.accessor)

  return docs.map((row) => {
    const out: Record<string, any> = {}
    for (const { c, i } of exportCols) {
      const key = c.id ?? `col${i}`
      out[key] = c.exportValue
        ? c.exportValue(row)
        : typeof c.accessor === 'function'
          ? c.accessor(row)
          : (row as any)[c.accessor as string]
    }
    return out
  })
}
