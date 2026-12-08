'use client'

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { FaDownload, FaTrashCan, FaShieldHalved } from 'react-icons/fa6'

/**
 * Self-service data subject rights (Oman PDPL).
 *
 * - "Download my data" satisfies access + portability.
 * - "Delete my account" starts the erasure flow (30-day grace period).
 */
export function DataRightsCard({ deletionRequestedAt }: { deletionRequestedAt?: string | null }) {
  const t = useTranslations('dataRights')
  const [exporting, setExporting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const handleExport = async () => {
    setExporting(true)
    setError(null)
    setDone(null)
    try {
      const res = await fetch('/api/privacy/export', { method: 'GET' })
      if (!res.ok) throw new Error('export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `my-data-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setError(t('exportFailed'))
    } finally {
      setExporting(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setError(null)
    try {
      const res = await fetch('/api/privacy/delete', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error ?? 'delete failed')
      setConfirming(false)
      setDone(
        t('deleteRequested', {
          date: new Date(data.deletionRequestedAt ?? Date.now()).toLocaleDateString(),
        }),
      )
      // Let the server component refresh so the button state updates.
      window.setTimeout(() => window.location.reload(), 1200)
    } catch {
      setError(t('deleteFailed'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FaShieldHalved />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold text-base-content">{t('title')}</h2>
          <p className="mt-1 text-sm text-base-content/70">{t('description')}</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert alert-error alert-soft mt-4 text-sm">
          <span>{error}</span>
        </div>
      )}
      {done && (
        <div role="status" className="alert alert-success alert-soft mt-4 text-sm">
          <span>{done}</span>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          className="btn btn-outline btn-sm gap-2"
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <FaDownload className="text-xs" />
          )}
          {exporting ? t('exporting') : t('export')}
        </button>

        {!deletionRequestedAt && (
          <button
            type="button"
            className="btn btn-error btn-outline btn-sm gap-2"
            onClick={() => setConfirming((v) => !v)}
            disabled={deleting}
          >
            <FaTrashCan className="text-xs" />
            {t('delete')}
          </button>
        )}
      </div>

      <p className="mt-2 text-xs text-base-content/50">{t('exportHelp')}</p>

      {confirming && !deletionRequestedAt && (
        <div className="mt-4 rounded-xl border border-error/30 bg-error/5 p-4">
          <h3 className="text-sm font-semibold text-base-content">{t('deleteTitle')}</h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">{t('deleteBody')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-error btn-sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? <span className="loading loading-spinner loading-sm" /> : t('confirmDelete')}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirming(false)}
              disabled={deleting}
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      )}

      {deletionRequestedAt && (
        <p className="mt-3 rounded-xl bg-warning/10 p-3 text-xs text-base-content/70">
          {t('deleteRequested', {
            date: new Date(deletionRequestedAt).toLocaleDateString('en-GB', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            }),
          })}
        </p>
      )}
    </section>
  )
}
