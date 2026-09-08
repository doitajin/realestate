'use client'

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ViewingRequestForm } from '@/components/ViewingRequestForm'
import { EnquiryForm } from '@/components/EnquiryForm'

export function PropertyActionTabs({
  propertyId,
  authenticated,
}: {
  propertyId: string
  authenticated: boolean
}) {
  const t = useTranslations('forms')
  const [activeTab, setActiveTab] = useState<'viewing' | 'enquiry'>('viewing')

  const tabs = [
    {
      key: 'viewing' as const,
      id: 'tab-viewing',
      label: t('tabViewing'),
      icon: (
        <>
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </>
      ),
    },
    {
      key: 'enquiry' as const,
      id: 'tab-enquiry',
      label: t('tabEnquiry'),
      icon: (
        <>
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </>
      ),
    },
  ]

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div role="tablist" className="tabs tabs-box bg-base-200/60 m-3 mb-0 rounded-2xl">
        {tabs.map((tab) => {
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              id={tab.id}
              role="tab"
              aria-selected={active}
              className={`tab flex-1 gap-2 text-sm font-semibold rounded-xl transition-all ${active ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
                }`}
              onClick={() => setActiveTab(tab.key)}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {tab.icon}
              </svg>
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="card-body">
        {activeTab === 'viewing' ? (
          <div>
            <h3 className="card-title text-base">{t('privateViewingTitle')}</h3>
            <p className="mb-4 mt-1 text-sm text-base-content/70">{t('privateViewingSubtitle')}</p>
            <ViewingRequestForm propertyId={propertyId} authenticated={authenticated} />
          </div>
        ) : (
          <div>

            <EnquiryForm propertyId={propertyId} authenticated={authenticated} />
          </div>
        )}
      </div>
    </div>
  )
}
