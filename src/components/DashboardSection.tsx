import React from 'react'

export function DashboardSection({
  title,
  description,
  actions,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="dash-section-head">
        <div>
          <h2 className="dash-section-title">{title}</h2>
          {description ? <p className="dash-section-sub">{description}</p> : null}
        </div>
        {actions ? <div className="dash-section-actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  )
}
