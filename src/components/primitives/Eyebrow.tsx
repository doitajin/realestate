import React from 'react'

export function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary ${className}`}
    >
      <span className="h-px w-6 bg-primary/60" />
      {children}
    </span>
  )
}
