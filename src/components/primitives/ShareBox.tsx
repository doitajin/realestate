import React from 'react'
import { ShareButtons } from '@/components/ShareButtons'

export function ShareBox({
  url,
  title,
  label = 'Share Listing:',
}: {
  url: string
  title: string
  label?: string
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-base-200 bg-base-100 p-4 shadow-xs">
      <span className="text-xs font-semibold text-base-content/70">{label}</span>
      <ShareButtons url={url} title={title} />
    </div>
  )
}
