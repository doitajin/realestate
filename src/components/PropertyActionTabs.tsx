'use client'

import React, { useState } from 'react'
import { ViewingRequestForm } from '@/components/ViewingRequestForm'
import { EnquiryForm } from '@/components/EnquiryForm'

export function PropertyActionTabs({
  propertyId,
  authenticated,
}: {
  propertyId: string
  authenticated: boolean
}) {
  const [activeTab, setActiveTab] = useState<'viewing' | 'enquiry'>('viewing')

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="tabs tabs-box bg-base-200/60 m-3 mb-0 rounded-2xl">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'viewing'}
          className={`tab flex-1 text-sm font-semibold rounded-xl transition-all ${
            activeTab === 'viewing' ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
          }`}
          onClick={() => setActiveTab('viewing')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
            <line x1="16" x2="16" y1="2" y2="6" />
            <line x1="8" x2="8" y1="2" y2="6" />
            <line x1="3" x2="21" y1="10" y2="10" />
          </svg>
          Schedule Viewing
        </button>
        <button
          type="button"
          id="tab-enquiry"
          role="tab"
          aria-selected={activeTab === 'enquiry'}
          className={`tab flex-1 text-sm font-semibold rounded-xl transition-all ${
            activeTab === 'enquiry' ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
          }`}
          onClick={() => setActiveTab('enquiry')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          Direct Enquiry
        </button>
      </div>

      <div className="card-body">
        {activeTab === 'viewing' ? (
          <div>
            <h3 className="card-title text-base">Request Private Viewing</h3>
            <p className="mb-4 mt-1 text-sm text-base-content/70">
              Choose your preferred date to inspect this property in person with the agent.
            </p>
            <ViewingRequestForm propertyId={propertyId} authenticated={authenticated} />
          </div>
        ) : (
          <div>
            <h3 className="card-title text-base">Ask a Question</h3>
            <p className="mb-4 mt-1 text-sm text-base-content/70">
              Request official property brochure, floor plans, or pricing details.
            </p>
            <EnquiryForm propertyId={propertyId} authenticated={authenticated} />
          </div>
        )}
      </div>
    </div>
  )
}
