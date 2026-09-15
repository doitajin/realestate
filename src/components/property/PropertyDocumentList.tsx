import React from 'react'
import { getTranslations } from 'next-intl/server'
import { FaFilePdf } from 'react-icons/fa6'

export type PropertyDocument = { id?: string | number; title: string; url: string }

export async function PropertyDocumentList({ documents }: { documents: PropertyDocument[] }) {
  if (documents.length === 0) return null
  const t = await getTranslations('properties')
  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-3 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <h3 className="border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
          {t('documentsHeading')}
        </h3>
        <div className="flex flex-col gap-2">
          {documents.map((doc, i) => (
            <a
              key={doc.id ?? i}
              href={doc.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-base-200 bg-base-200/50 p-3 text-xs font-semibold text-base-content transition-colors hover:bg-base-200"
            >
              <div className="flex items-center gap-2">
                <FaFilePdf className="flex-shrink-0 text-base text-error" />
                <span className="truncate">{doc.title}</span>
              </div>
              <span className="text-[11px] text-primary">{t('downloadLabel')} ↓</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
