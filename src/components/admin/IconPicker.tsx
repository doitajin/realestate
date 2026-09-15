'use client'

import React, { useMemo, useState } from 'react'
import { Button, FieldDescription, FieldLabel, useField, useLocale } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import type { IconType } from 'react-icons'
import { iconRegistry, getIconEntry } from '@/lib/icons/registry'
import { Icon } from '@/components/Icon'
import { toLabelString } from '@/lib/adminLabel'
import { useAdminT } from '@/lib/adminI18n'

/**
 * Searchable Font Awesome 6 icon picker for the Payload admin. Stores the
 * registry key (e.g. "swimming-pool") in the underlying text field so it can be
 * rendered anywhere via the shared <Icon> component.
 *
 * Rendered with Payload's native field chrome (FieldLabel / FieldDescription /
 * Button) and theme tokens so it matches the default CMS look. The icon grid
 * uses a small scoped stylesheet below (Payload has no icon-grid primitive).
 *
 * Restrict to a subset via `admin.iconAllowlist` (array of registry keys),
 * e.g. `SOCIAL_ICON_KEYS` for social-brand-only pickers.
 */
export const IconPicker: FieldClientComponent = ({ path, field, readOnly }) => {
  const fieldState = useField({ path: (path ?? '') as string }) as unknown as {
    value: unknown
    setValue: (val: unknown, disableModifyingForm?: boolean) => void
  }
  const currentValue = (typeof fieldState.value === 'string' ? fieldState.value : '') || ''
  const setValue = fieldState.setValue
  const [query, setQuery] = useState('')

  const locale = useLocale()
  const t = useAdminT()
  const localeCode = (locale as { code?: string } | undefined)?.code
  const labelText =
    toLabelString((field as { label?: unknown })?.label, localeCode) ||
    t('admin.iconPicker.fallbackLabel')

  const current = getIconEntry(currentValue)
  const q = query.trim().toLowerCase()

  // Optional subset restriction from field config (admin.iconAllowlist).
  const allowlist = (field as { admin?: { iconAllowlist?: unknown } })?.admin?.iconAllowlist
  const pool = useMemo(() => {
    if (!Array.isArray(allowlist) || allowlist.length === 0) return iconRegistry
    const allowed = new Set(allowlist.filter((k): k is string => typeof k === 'string'))
    const subset = iconRegistry.filter((e) => allowed.has(e.key))
    return subset.length > 0 ? subset : iconRegistry
  }, [field])

  const filtered = useMemo(() => {
    if (!q) return pool
    return pool.filter(
      (e) =>
        e.key.includes(q) ||
        e.label.toLowerCase().includes(q) ||
        e.keywords.some((k) => k.includes(q)),
    )
  }, [q, pool])

  const select = (key: string) => setValue(key)

  return (
    <div className="field-type icon-picker">
      <style>{`
        .icon-picker__preview{display:flex;align-items:center;gap:var(--base,12px);padding:10px 12px;border:1px solid var(--theme-elevation-150,#e5e5e5);border-radius:6px;background:var(--theme-elevation-50,#fafafa)}
        .icon-picker__swatch{display:flex;align-items:center;justify-content:center;width:44px;height:44px;flex:none;border-radius:8px;background:var(--theme-elevation-100,#f0f0f0);font-size:24px;color:var(--theme-text,#111)}
        .icon-picker__meta{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
        .icon-picker__name{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .icon-picker__key{font-family:var(--font-mono,monospace);font-size:11px;opacity:.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .icon-picker__search{display:flex;align-items:center;gap:8px;margin-top:10px}
        .icon-picker__search input{flex:1;min-width:0;height:38px;padding:0 12px;border:1px solid var(--theme-elevation-150,#e5e5e5);border-radius:6px;background:var(--theme-elevation-0,#fff);color:var(--theme-text,#111);font-size:13px;outline:none}
        .icon-picker__search input:focus{border-color:var(--theme-primary,#0069ff)}
        .icon-picker__count{flex:none;font-size:11px;font-variant-numeric:tabular-nums;opacity:.55;white-space:nowrap}
        .icon-picker__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px;max-height:300px;overflow-y:auto;margin-top:10px;padding:8px;border:1px solid var(--theme-elevation-150,#e5e5e5);border-radius:6px;background:var(--theme-elevation-0,#fff)}
        .icon-picker__cell{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:8px 4px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--theme-text,#111);font-size:10px;line-height:1.2;cursor:pointer;transition:background .12s,border-color .12s}
        .icon-picker__cell:hover:not(:disabled){background:var(--theme-elevation-50,#fafafa);border-color:var(--theme-elevation-150,#e5e5e5)}
        .icon-picker__cell:focus-visible{outline:2px solid var(--theme-primary,#0069ff);outline-offset:1px}
        .icon-picker__cell--selected{background:var(--theme-elevation-100,#f0f0f0);border-color:var(--theme-text,#111);font-weight:600}
        .icon-picker__cell:disabled{cursor:default;opacity:.75}
        .icon-picker__glyph{font-size:20px;line-height:1}
        .icon-picker__cell--selected .icon-picker__glyph{font-size:22px}
        .icon-picker__tag{width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
        .icon-picker__check{position:absolute;top:3px;right:3px;display:flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:var(--theme-success,#4caf50);color:#fff;font-size:9px;line-height:1}
        .icon-picker__empty{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 12px;text-align:center;font-size:13px;opacity:.75}
      `}</style>

      <FieldLabel label={(field as { label?: any })?.label} path={path as string} />

      {/* Current selection */}
      <div className="icon-picker__preview">
        <span className="icon-picker__swatch">
          <Icon name={currentValue} fallback="circle-check" />
        </span>
        <span className="icon-picker__meta">
          <span className="icon-picker__name">{current ? current.label : (currentValue || t('admin.iconPicker.noIconSelected'))}</span>
          <span className="icon-picker__key">{current ? current.key : '—'}</span>
        </span>
        {!readOnly && currentValue ? (
          <Button buttonStyle="subtle" size="small" onClick={() => setValue('')}>
            {t('admin.iconPicker.clear')}
          </Button>
        ) : null}
      </div>

      {/* Search */}
      {!readOnly && (
        <div className="icon-picker__search">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.iconPicker.searchPlaceholder')}
            aria-label={t('admin.iconPicker.searchAria')}
          />
          <span className="icon-picker__count">
            {filtered.length} / {pool.length}
          </span>
        </div>
      )}

      {/* Grid */}
      <div className="icon-picker__grid" role="listbox" aria-label={labelText}>
        {filtered.map((entry) => {
          const isSelected = entry.key === (current?.key ?? currentValue)
          const Cmp: IconType = entry.component
          return (
            <button
              key={entry.key}
              type="button"
              role="option"
              aria-selected={isSelected}
              title={`${entry.label} (${entry.key})`}
              disabled={readOnly}
              onClick={() => select(entry.key)}
              className={'icon-picker__cell' + (isSelected ? ' icon-picker__cell--selected' : '')}
            >
              {isSelected ? <span className="icon-picker__check">✓</span> : null}
              <span className="icon-picker__glyph">
                <Cmp />
              </span>
              <span className="icon-picker__tag">{entry.label}</span>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div className="icon-picker__empty">
            <span>{t('admin.iconPicker.noMatch', { query })}</span>
            <Button buttonStyle="subtle" size="small" onClick={() => setQuery('')}>
              {t('admin.iconPicker.clearSearch')}
            </Button>
          </div>
        )}
      </div>

      <FieldDescription description={(field as { admin?: { description?: any } })?.admin?.description} path={path as string} />
    </div>
  )
}
