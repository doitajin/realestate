'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'
import { useTranslations } from 'next-intl'

export const SortSelect = ({ basePath, className = '' }: { basePath: string; className?: string }) => {
  const t = useTranslations('properties')
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('sort', e.target.value)
    sp.delete('page')
    router.push(`${basePath}?${sp.toString()}`)
  }

  return (
    <div className="relative inline-flex items-center">
      <div className="absolute left-3.5 pointer-events-none flex items-center text-base-content/50">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="11" y1="5" x2="17" y2="5" />
          <line x1="11" y1="12" x2="15" y2="12" />
          <line x1="11" y1="19" x2="13" y2="19" />
          <polyline points="7 3 3 7 7 11" />
          <polyline points="3 17 7 13 3 13" />
          <line x1="3" y1="17" x2="7" y2="17" />
        </svg>
      </div>
      <select
        className={`select select-bordered select-sm rounded-xl ${className}`.trim()}
        defaultValue={searchParams.get('sort') ?? 'newest'}
        onChange={handleChange}
        aria-label={t('sortBy')}
      >
        <option value="newest">{t('sortBy')}: {t('sortNewest')}</option>
        <option value="price-asc">{t('sortPriceLow')}</option>
        <option value="price-desc">{t('sortPriceHigh')}</option>
        <option value="area-asc">Area: Small to Large</option>
        <option value="area-desc">Area: Large to Small</option>
        {searchParams.get('lat') && searchParams.get('lng') && (
          <option value="distance">{t('sortDistance')}</option>
        )}
      </select>
    </div>
  )
}