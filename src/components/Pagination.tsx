'use client'

import Link from 'next/link'
import React from 'react'
import { useTranslations } from 'next-intl'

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
  const t = useTranslations('common')
  if (totalPages <= 1) return null

  const build = (p: number) => {
    const sp = new URLSearchParams(params)
    sp.set('page', String(p))
    return `${basePath}?${sp.toString()}`
  }

  return (
    <div className="join" aria-label={t('ariaPagination')}>
      {page > 1 && (
        <Link href={build(page - 1)} className="join-item btn btn-outline btn-sm">
          « {t('prev')}
        </Link>
      )}
      <button className="join-item btn btn-sm btn-disabled">
        {t('pageOf', { page, total: totalPages })}
      </button>
      {page < totalPages && (
        <Link href={build(page + 1)} className="join-item btn btn-outline btn-sm">
          {t('next')} »
        </Link>
      )}
    </div>
  )
}