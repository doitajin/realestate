import React from 'react'
import { ShareButtons } from '@/components/ShareButtons'

/**
 * `label` is required on purpose — an English default here would survive
 * call-site cleanup and ship English onto `/ar`.
 */
export function ShareBox({
  url,
  title,
  label,
}: {
  url: string
  title: string
  label: string
}) {
  return (
    <div className="border border-base-200 bg-base-100 p-4 shadow-xs">
      <span className="text-xs font-semibold text-base-content/70">{label}</span>
      <ShareButtons url={url} title={title} />
    </div>
  )
}
