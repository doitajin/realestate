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
  active: 'Active',
  completed: 'Completed',
}

export const ProjectCard = ({ project }: { project: any }) => {
  const name = locText(project.name)
  const location = locText(project.location?.name)
  const status = STATUS_LABELS[project.status] ?? project.status

  return (
    <Link href={`/projects/${project.slug}`} className="card" style={{ textDecoration: 'none' }}>
      <div className="card-media">
        {project.heroImage?.url ? (
          <img src={project.heroImage.url} alt={name} loading="lazy" />
        ) : (
          <div className="card-media-placeholder">No image preview</div>
        )}
        <span className="badge badge-top" style={{ background: 'rgba(15, 23, 32, 0.85)' }}>
          {status}
        </span>
        {project.featured && <span className="badge badge-featured">Featured Development</span>}
      </div>
      <div className="card-body">
        <h3 className="card-title" style={{ fontSize: '1.2rem' }}>{name}</h3>
        {location && (
          <p className="card-location">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {location}
          </p>
        )}
        <div className="card-specs" style={{ marginTop: '0.4rem' }}>
          {project.completionStatus ? (
            <span className="card-specs-pill">
              🏗️ {project.completionStatus.replace(/_/g, ' ')}
            </span>
          ) : null}
          {project.totalUnits ? (
            <span className="card-specs-pill">
              {project.totalUnits} Units
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}