import Link from 'next/link'

export const DeveloperCard = ({ developer }: { developer: any }) => {
  return (
    <Link href={`/developers/${developer.slug}`} className="card developer-card bg-base-100 shadow">
      <div className="card-body">
        {developer.logo?.url ? (
          <img src={developer.logo.url} alt={developer.name} className="developer-logo" />
        ) : (
          <div className="developer-initials">{developer.name?.slice(0, 2).toUpperCase()}</div>
        )}
        <h3 className="card-title">{developer.name}</h3>
        <p className="card-specs">{developer.projectCount ?? 0} projects</p>
      </div>
    </Link>
  )
}