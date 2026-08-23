import Link from 'next/link'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

export const LocationCard = ({ location }: { location: any }) => {
  const name = locText(location.name)
  const count = typeof location.propertyCount === 'number' ? location.propertyCount : 0

  return (
    <Link href={`/locations/${location.slug}`} className="card location-card" style={{ textDecoration: 'none' }}>
      <div className="card-body" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'rgba(20, 99, 86, 0.08)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <span className="card-specs-pill" style={{ background: 'var(--surface-2)', fontWeight: 600, color: 'var(--primary)' }}>
            {count} {count === 1 ? 'property' : 'properties'}
          </span>
        </div>
        <h3 className="card-title" style={{ fontSize: '1.15rem', marginTop: '0.25rem' }}>{name}</h3>
        <p className="card-specs" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
          Explore residences & developments →
        </p>
      </div>
    </Link>
  )
}