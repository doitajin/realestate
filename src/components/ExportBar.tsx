'use client'

import { downloadCSV, downloadPDF, type ExportColumn } from '@/lib/export'

export function ExportBar({
  rows,
  columns,
  filename,
  title,
  disabled,
}: {
  rows: Record<string, any>[]
  columns: ExportColumn[]
  filename: string
  title?: string
  disabled?: boolean
}) {
  const empty = !rows || rows.length === 0
  return (
    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        disabled={empty || disabled}
        onClick={() => downloadCSV(filename, rows, columns)}
        title={empty ? 'No data to export' : 'Download as CSV'}
      >
        ⬇ CSV
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        disabled={empty || disabled}
        onClick={() => downloadPDF(filename, { title, rows, columns })}
        title={empty ? 'No data to export' : 'Download as PDF (print)'}
      >
        ⬇ PDF
      </button>
    </div>
  )
}
