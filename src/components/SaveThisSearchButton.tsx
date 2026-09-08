'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { SaveSearchModal } from './SaveSearchModal'

export const SaveThisSearchButton = () => {
  const t = useTranslations('dashboard.customer')
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="btn btn-sm btn-outline btn-primary"
        onClick={() => setOpen(true)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        {t('saveThisSearch')}
      </button>
      {open && <SaveSearchModal onClose={() => setOpen(false)} />}
    </>
  )
}
