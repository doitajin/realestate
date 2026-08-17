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
    <Link href={`/projects/${project.slug}`} className="card">
      <div className="card-media">
        {project.heroImage?.url ? (
          <img src={project.heroImage.url} alt={name} loading="lazy" />
        ) : (
          <div className="card-media-placeholder">No image</div>
        )}
        {project.featured && <span className="badge badge-featured">Featured</span>}
      </div>
      <div className="card-body">
        <h3 className="card-title">{name}</h3>
        <p className="card-location">{location}</p>
        <p className="card-specs">
          {status}
          {project.completionStatus ? ` · ${project.completionStatus.replace(/_/g, ' ')}` : ''}
        </p>
      </div>
    </Link>
  )
}