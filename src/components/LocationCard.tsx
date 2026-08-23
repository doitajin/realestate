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
  const desc = locText(location.description)
  const count = typeof location.propertyCount === 'number' ? location.propertyCount : 0
  const image = location.image?.url

  return (
    <Link 
      href={`/properties/search?location=${location.id}`} 
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white border border-base-200 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 p-6 no-underline"
    >
      {image ? (
        <div className="absolute inset-0 z-0 opacity-15 group-hover:opacity-25 transition-opacity bg-cover bg-center" style={{ backgroundImage: `url(${image})` }} />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-primary/5 via-transparent to-base-200/50 pointer-events-none" />
      )}
      
      <div className="relative z-10 flex items-start justify-between mb-8">
        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </div>
        <span className="badge badge-soft font-semibold text-xs py-2 px-3 bg-base-100 border border-base-300 shadow-xs">
          {count} {count === 1 ? 'Property' : 'Properties'}
        </span>
      </div>

      <div className="relative z-10 flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-base-content group-hover:text-primary transition-colors">
          {name}
        </h3>
        {desc ? (
          <p className="text-sm text-base-content/70 line-clamp-2 leading-relaxed">
            {desc}
          </p>
        ) : (
          <p className="text-sm text-base-content/60 leading-relaxed">
            Explore verified villas, apartments, and developments in {name}.
          </p>
        )}
        <div className="flex items-center gap-1 text-xs font-bold text-primary mt-3 group-hover:translate-x-1 transition-transform">
          <span>Explore listings</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </Link>
  )
}
