import React from 'react'

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span className={`skeleton${className ? ' ' + className : ''}`} style={style} aria-hidden />
}

export function PropertyCardSkeleton() {
  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60" aria-hidden>
      <Skeleton style={{ aspectRatio: '4 / 3', borderRadius: 0 }} />
      <div className="card-body" style={{ gap: '0.5rem' }}>
        <Skeleton style={{ height: 18, width: '70%' }} />
        <Skeleton style={{ height: 14, width: '50%' }} />
        <Skeleton style={{ height: 20, width: '40%', marginTop: 4 }} />
      </div>
    </div>
  )
}
