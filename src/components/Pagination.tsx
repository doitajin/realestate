import Link from 'next/link'
import React from 'react'

export const Pagination = ({
  page,
  totalPages,
  basePath,
  params,
}: {
  page: number
  totalPages: number
  basePath: string
  params: Record<string, string>
}) => {
  if (totalPages <= 1) return null

  const build = (p: number) => {
    const sp = new URLSearchParams(params)
    sp.set('page', String(p))
    return `${basePath}?${sp.toString()}`
  }

  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 && (
        <Link href={build(page - 1)} className="btn btn-ghost btn-sm">
          ← Prev
        </Link>
      )}
      <span className="pagination-info">
        Page {page} of {totalPages}
      </span>
      {page < totalPages && (
        <Link href={build(page + 1)} className="btn btn-ghost btn-sm">
          Next →
        </Link>
      )}
    </nav>
  )
}
