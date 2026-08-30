import React from 'react'
import { ProjectCard } from '@/components/ProjectCard'

export function ProjectGrid({
  projects,
  empty,
  className = '',
}: {
  projects: any[]
  empty?: React.ReactNode
  className?: string
}) {
  if (projects.length === 0) {
    return <>{empty ?? null}</>
  }
  return (
    <div className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {projects.map((p) => (
        <ProjectCard key={p.id} project={p} />
      ))}
    </div>
  )
}
