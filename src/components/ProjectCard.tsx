import Link from 'next/link'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Active Development',
  completed: 'Completed',
  planning: 'Planning Stage',
  upcoming: 'Upcoming',
}

export const ProjectCard = ({ project }: { project: any }) => {
  const name = locText(project.name)
  const location = locText(project.location?.name)
  const status = STATUS_LABELS[project.status] ?? project.status
  const imageUrl = project.heroImage?.url

  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white border border-base-200 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 no-underline"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-base-200">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 via-base-200 to-base-300 text-primary p-6 text-center">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-70">
              <path d="M2 20h20" /><path d="M4 20V10l8-6 8 6v10" /><path d="M10 20v-6h4v6" />
            </svg>
            <span className="text-xs font-bold tracking-wider uppercase opacity-75">Master Development</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex gap-2 z-10">
          <span className={`text-xs font-bold px-3 py-1 rounded-full shadow-sm text-white ${project.status === 'completed' ? 'bg-[#0f5132]' : 'bg-slate-700'}`}>
            {status}
          </span>
          {project.featured && (
            <span className="text-xs font-bold px-3 py-1 rounded-full shadow-sm text-white bg-amber-600">
              Featured
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          {location && (
            <div className="flex items-center gap-1.5 text-xs text-base-content/60 font-medium">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-primary">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{location}</span>
            </div>
          )}
          <h3 className="text-lg font-bold text-base-content line-clamp-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-base-100 text-xs text-base-content/70 font-medium">
          {project.completionStatus ? (
            <span className="flex items-center gap-1 bg-base-200/50 px-2.5 py-1 rounded-lg">
              🏗️ {project.completionStatus.replace(/_/g, ' ')}
            </span>
          ) : null}
          {project.totalUnits ? (
            <span className="flex items-center gap-1 bg-base-200/50 px-2.5 py-1 rounded-lg">
              🏢 {project.totalUnits} Units
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
