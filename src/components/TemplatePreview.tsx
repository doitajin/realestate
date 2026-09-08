'use client'

import { useState } from 'react'

type Template = {
  id: number | string
  key: string
  name: string
  category: string
  channel: string
  enabled: boolean
  subject?: string
  body: string
  variables?: { token: string; description?: string }[]
  sampleData?: Record<string, any>
  /** True when the application resolves this key at send time. */
  linked?: boolean
}

const CHANNEL_LABEL: Record<string, string> = {
  in_app: 'In-app only',
  email: 'Email only',
  both: 'Email + in-app',
}

function substitute(template: string, data: Record<string, any>): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    const val = data[key]
    return val === undefined || val === null ? `{{${key}}}` : String(val)
  })
}

export function TemplatePreview({ template }: { template: Template }) {
  const [editing, setEditing] = useState(false)
  const [sample, setSample] = useState(
    template.sampleData && typeof template.sampleData === 'object'
      ? JSON.stringify(template.sampleData, null, 2)
      : '{\n  \n}',
  )

  let parsed: Record<string, any> = {}
  try {
    parsed = sample.trim() ? JSON.parse(sample) : {}
  } catch {
    parsed = {}
  }

  const subjectPreview = template.subject ? substitute(template.subject, parsed) : ''
  const bodyPreview = substitute(template.body, parsed)

  return (
    <div className="card bg-base-100 shadow-sm overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-base-300 px-4 py-3">
        <div className="min-w-0">
          <strong className="text-sm font-semibold text-base-content">{template.name}</strong>
          <span className="badge badge-ghost badge-sm ml-2">{template.key}</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`badge badge-sm ${template.enabled ? 'badge-success' : 'badge-warning'}`}
            >
              {template.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <span className="badge badge-ghost badge-sm">
              {CHANNEL_LABEL[template.channel] ?? template.channel}
            </span>
            {template.linked === false && (
              <span
                className="badge badge-warning badge-sm"
                title="No code path sends this key, so it is never delivered."
              >
                Not referenced by code
              </span>
            )}
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditing((e) => !e)}>
          {editing ? 'Done' : 'Preview'}
        </button>
      </div>

      <div className="card-body gap-3">
        {template.subject && (
          <p className="font-semibold text-base-content">
            Subject: {subjectPreview}
          </p>
        )}
        <div className="whitespace-pre-wrap rounded-box border border-base-300 bg-base-200 p-3 text-sm text-base-content">
          {bodyPreview}
        </div>

        {template.variables && template.variables.length > 0 && (
          <div>
            <p className="mb-1 text-xs text-base-content/70">Supported tokens:</p>
            <div className="flex flex-wrap gap-1.5">
              {template.variables.map((v) => (
                <span
                  key={v.token}
                  title={v.description || ''}
                  className="badge badge-ghost badge-sm font-mono"
                >
                  {`{{${v.token}}}`}
                </span>
              ))}
            </div>
          </div>
        )}

        {editing && (
          <div>
            <label className="mb-1 block text-xs text-base-content/70">
              Sample data (JSON) — edit to preview substitution:
            </label>
            <textarea
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              rows={5}
              className="textarea textarea-bordered font-mono text-sm w-full"
            />
          </div>
        )}
      </div>
    </div>
  )
}
