import Link from 'next/link'
import Image from 'next/image'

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
      className="card group relative overflow-hidden bg-base-100 shadow-sm ring-1 ring-base-300/60 hover:shadow-md hover:ring-primary/40 transition-all duration-300 no-underline"
    >
      <figure className="relative aspect-[16/10] w-full overflow-hidden bg-base-200 m-0">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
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
          <span className={`badge ${project.status === 'completed' ? 'badge-primary badge-sm' : 'badge-neutral badge-sm'}`}>
            {status}
          </span>
          {project.featured && (
            <span className="badge badge-warning badge-sm">Featured</span>
          )}
        </div>
      </figure>

      <div className="card-body gap-3 p-5">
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
          <h3 className="card-title text-lg">
            {name}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-base-200 text-xs text-base-content/70 font-medium">
          {project.completionStatus ? (
            <span className="badge badge-soft gap-1">
              🏗️ {project.completionStatus.replace(/_/g, ' ')}
            </span>
          ) : null}
          {project.totalUnits ? (
            <span className="badge badge-soft gap-1">
              🏢 {project.totalUnits} Units
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
