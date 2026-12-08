'use client'

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Calendar, Mail } from 'lucide-react'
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
      Icon: Calendar,
    },
    {
      key: 'enquiry' as const,
      id: 'tab-enquiry',
      label: t('tabEnquiry'),
      Icon: Mail,
    },
  ]

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div role="tablist" className="tabs tabs-box bg-base-200/60 m-3 mb-0 rounded-2xl">
        {tabs.map((tab) => {
          const active = activeTab === tab.key
          const TabIcon = tab.Icon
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
              <TabIcon className="h-4 w-4" aria-hidden="true" />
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
