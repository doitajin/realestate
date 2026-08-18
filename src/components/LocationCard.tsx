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
  return (
    <Link href={`/locations/${location.slug}`} className="card location-card bg-base-100 shadow">
      <div className="card-body">
        <h3 className="card-title">{name}</h3>
        <p className="card-specs">
          {typeof location.propertyCount === 'number' ? `${location.propertyCount} properties` : 'Browse'}
        </p>
      </div>
    </Link>
  )
}