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
    <div className="join" aria-label="Pagination">
      {page > 1 && (
        <Link href={build(page - 1)} className="join-item btn btn-outline btn-sm">
          « Prev
        </Link>
      )}
      <button className="join-item btn btn-sm btn-disabled">
        Page {page} of {totalPages}
      </button>
      {page < totalPages && (
        <Link href={build(page + 1)} className="join-item btn btn-outline btn-sm">
          Next »
        </Link>
      )}
    </div>
  )
}
