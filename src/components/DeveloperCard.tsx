'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'

export const DeveloperCard = ({ developer }: { developer: any }) => {
  const t = useTranslations('projects')
  const tDev = useTranslations('developers')
  const locale = useLocale()
  const count = developer.projectCount ?? 0
  return (
    <Link href={getLocalizedPath(locale, `/developers/${developer.slug}`)} className="card developer-card" style={{ textDecoration: 'none' }}>
      <div className="card-body" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          {developer.logo?.url ? (
            <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', background: 'var(--surface-2)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Image src={developer.logo.url} alt={developer.name} width={48} height={48} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          ) : (
            <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(20, 99, 86, 0.1)', color: 'var(--primary)', fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {developer.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="card-specs-pill" style={{ fontWeight: 600, color: 'var(--primary)' }}>
            {count} {t('project', { count })}
          </span>
        </div>
        <h3 className="card-title" style={{ fontSize: '1.2rem', margin: '0 0 0.25rem' }}>{developer.name}</h3>
        <p style={{ color: 'var(--muted)', fontSize: '0.86rem', margin: 0 }}>{tDev('pageSubtitle', { defaultValue: 'Master Developer in Oman' })}</p>
      </div>
    </Link>
  )
}