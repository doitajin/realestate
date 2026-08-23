'use client'

import React from 'react'

export interface ProjectMilestone {
  phase?: string
  title: string
  status?: 'completed' | 'in_progress' | 'upcoming' | string
  timeframe?: string
  description?: string
}

export interface ProjectTimelineProps {
  completionStatus?: 'ready' | 'under_construction' | 'off_plan' | string
  status?: string
  milestones?: ProjectMilestone[]
  constructionProgress?: number
}

export function ProjectTimeline({
  completionStatus = 'under_construction',
  status,
  milestones,
  constructionProgress,
}: ProjectTimelineProps) {
  // If custom milestones exist in CMS, render them
  const hasCustomMilestones = Array.isArray(milestones) && milestones.length > 0

  // Default fallback milestones
  let defaultStep = 1
  if (completionStatus === 'off_plan') defaultStep = 0
  else if (completionStatus === 'under_construction') defaultStep = 1
  else if (completionStatus === 'ready' || status === 'completed') defaultStep = 3

  const defaultSteps: ProjectMilestone[] = [
    {
      title: 'Planning & Master Design',
      phase: 'Phase 1',
      description: 'Architectural approvals, environmental compliance, and site prep.',
      timeframe: 'Completed',
      status: 'completed',
    },
    {
      title: 'Ground Breaking & Structural Works',
      phase: 'Phase 2',
      description: 'Foundation, concrete superstructure, and core engineering.',
      timeframe: defaultStep > 1 ? 'Completed' : defaultStep === 1 ? 'In Progress' : 'Upcoming',
      status: defaultStep > 1 ? 'completed' : defaultStep === 1 ? 'in_progress' : 'upcoming',
    },
    {
      title: 'Façade & Interior Fitout',
      phase: 'Phase 3',
      description: 'Luxury glazing, MEP services, smart home fittings, and landscaping.',
      timeframe: defaultStep > 2 ? 'Completed' : defaultStep === 2 ? 'In Progress' : 'Upcoming',
      status: defaultStep > 2 ? 'completed' : defaultStep === 2 ? 'in_progress' : 'upcoming',
    },
    {
      title: 'Handover & Ready for Occupation',
      phase: 'Phase 4',
      description: 'Municipality snagging, title deed issuance, and resident keys handover.',
      timeframe: defaultStep >= 3 ? 'Ready' : 'Estimated Completion',
      status: defaultStep >= 3 ? 'completed' : 'upcoming',
    },
  ]

  const activeSteps = hasCustomMilestones ? milestones : defaultSteps

  return (
    <div className="w-full flex flex-col gap-6 py-2">
      {typeof constructionProgress === 'number' && (
        <div className="flex flex-col gap-2 p-4 rounded-2xl bg-base-100 border border-base-200 shadow-xs">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-base-content uppercase tracking-wider">
              Overall Construction Progress
            </span>
            <span className="font-bold text-primary font-mono text-sm">
              {constructionProgress}%
            </span>
          </div>
          <div className="w-full bg-base-200 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, constructionProgress))}%` }}
            />
          </div>
        </div>
      )}

      <ul className="timeline timeline-vertical lg:timeline-horizontal w-full">
        {activeSteps.map((step, idx) => {
          const isDone = step.status === 'completed'
          const isCurrent = step.status === 'in_progress'

          return (
            <li key={step.phase || step.title || idx} className="flex-1">
              {idx > 0 && (
                <hr className={isDone || isCurrent ? 'bg-primary' : 'bg-base-300'} />
              )}
              <div className="timeline-start text-xs font-mono text-base-content/60 font-semibold mb-1">
                {step.phase || `Phase ${idx + 1}`}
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
                  {step.timeframe && (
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
                  )}
                </div>
                <h4 className="text-sm font-bold font-display text-base-content leading-snug">
                  {step.title}
                </h4>
                {step.description && (
                  <p className="text-xs text-base-content/70 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                )}
              </div>
              {idx < activeSteps.length - 1 && (
                <hr className={isDone ? 'bg-primary' : 'bg-base-300'} />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
