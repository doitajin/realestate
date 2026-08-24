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
    <div
      style={{
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-sm)',
        overflow: 'hidden',
        background: 'var(--surface-2)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.6rem 0.85rem',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div>
          <strong style={{ fontSize: '0.9rem' }}>{template.name}</strong>
          <span className="badge badge-ghost" style={{ marginLeft: '0.5rem' }}>
            {template.key}
          </span>
        </div>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditing((e) => !e)}>
          {editing ? 'Done' : 'Preview'}
        </button>
      </div>

      <div style={{ padding: '0.85rem' }}>
        {template.subject && (
          <p style={{ margin: '0 0 0.5rem', fontWeight: 600, color: '#0f172a' }}>
            Subject: {subjectPreview}
          </p>
        )}
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.75rem',
            whiteSpace: 'pre-wrap',
            fontSize: '0.88rem',
            color: '#0f172a',
            minHeight: '3rem',
          }}
        >
          {bodyPreview}
        </div>

        {template.variables && template.variables.length > 0 && (
          <div style={{ marginTop: '0.6rem' }}>
            <p style={{ margin: '0 0 0.3rem', fontSize: '0.75rem', color: '#64748b' }}>Supported tokens:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {template.variables.map((v) => (
                <span
                  key={v.token}
                  title={v.description || ''}
                  style={{
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono, monospace)',
                    background: 'var(--surface-2)',
                    padding: '0.15rem 0.4rem',
                    borderRadius: '3px',
                    color: '#334155',
                  }}
                >
                  {`{{${v.token}}}`}
                </span>
              ))}
            </div>
          </div>
        )}

        {editing && (
          <div style={{ marginTop: '0.75rem' }}>
            <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '0.25rem' }}>
              Sample data (JSON) — edit to preview substitution:
            </label>
            <textarea
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              rows={5}
              style={{
                width: '100%',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.8rem',
                padding: '0.5rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-color)',
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
