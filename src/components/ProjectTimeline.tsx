'use client'

import React from 'react'

export interface ProjectTimelineProps {
  completionStatus?: 'ready' | 'under_construction' | 'off_plan' | string
  status?: string
}

export function ProjectTimeline({ completionStatus = 'under_construction', status }: ProjectTimelineProps) {
  // Determine current active milestone index (0 to 3)
  let currentStep = 1
  if (completionStatus === 'off_plan') currentStep = 0
  else if (completionStatus === 'under_construction') currentStep = 1
  else if (completionStatus === 'ready' || status === 'completed') currentStep = 3

  const steps = [
    {
      title: 'Planning & Master Design',
      phase: 'Phase 1',
      description: 'Architectural approvals, environmental compliance, and site prep.',
      timeframe: 'Completed',
    },
    {
      title: 'Ground Breaking & Structural Works',
      phase: 'Phase 2',
      description: 'Foundation, concrete superstructure, and core engineering.',
      timeframe: currentStep > 1 ? 'Completed' : currentStep === 1 ? 'In Progress' : 'Upcoming',
    },
    {
      title: 'Façade & Interior Fitout',
      phase: 'Phase 3',
      description: 'Luxury glazing, MEP services, smart home fittings, and landscaping.',
      timeframe: currentStep > 2 ? 'Completed' : currentStep === 2 ? 'In Progress' : 'Upcoming',
    },
    {
      title: 'Handover & Ready for Occupation',
      phase: 'Phase 4',
      description: 'Municipality snagging, title deed issuance, and resident keys handover.',
      timeframe: currentStep >= 3 ? 'Ready' : 'Estimated Completion',
    },
  ]

  return (
    <div className="w-full py-2">
      <ul className="timeline timeline-vertical lg:timeline-horizontal w-full">
        {steps.map((step, idx) => {
          const isDone = idx < currentStep
          const isCurrent = idx === currentStep
          const isPending = idx > currentStep

          return (
            <li key={step.phase} className="flex-1">
              {idx > 0 && (
                <hr className={isDone || isCurrent ? 'bg-primary' : 'bg-base-300'} />
              )}
              <div className="timeline-start text-xs font-mono text-base-content/60 font-semibold mb-1">
                {step.phase}
              </div>
              <div className="timeline-middle">
                {isDone ? (
                  <span className="w-7 h-7 rounded-full bg-primary text-primary-content flex items-center justify-center shadow-sm">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                ) : isCurrent ? (
                  <span className="relative flex h-7 w-7 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/40 opacity-75" />
                    <span className="relative inline-flex rounded-full h-6 w-6 bg-primary text-primary-content items-center justify-center shadow-md">
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </span>
                  </span>
                ) : (
                  <span className="w-6 h-6 rounded-full bg-base-200 border-2 border-base-300 flex items-center justify-center text-base-content/40 text-xs font-bold">
                    {idx + 1}
                  </span>
                )}
              </div>
              <div
                className={`timeline-end timeline-box rounded-2xl p-4 my-2 border transition-all ${
                  isCurrent
                    ? 'bg-base-100 border-primary/40 shadow-soft ring-1 ring-primary/20'
                    : isDone
                      ? 'bg-base-100/80 border-base-200 opacity-90'
                      : 'bg-base-200/40 border-base-300/60 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`badge badge-sm font-semibold ${
                      isDone
                        ? 'badge-success text-white'
                        : isCurrent
                          ? 'badge-primary text-white'
                          : 'badge-ghost text-base-content/60'
                    }`}
                  >
                    {step.timeframe}
                  </span>
                </div>
                <h4 className="text-sm font-bold font-display text-base-content leading-snug">
                  {step.title}
                </h4>
                <p className="text-xs text-base-content/70 mt-1 leading-relaxed">
                  {step.description}
                </p>
              </div>
              {idx < steps.length - 1 && (
                <hr className={isDone ? 'bg-primary' : 'bg-base-300'} />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
