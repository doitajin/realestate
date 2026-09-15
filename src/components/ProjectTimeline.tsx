'use client'

import React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { locText } from '@/lib/i18n-text'
import { enumLabel } from '@/lib/enumLabels'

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
  expectedCompletionDate?: string
}

export function ProjectTimeline({
  completionStatus,
  status,
  milestones,
  constructionProgress,
  expectedCompletionDate,
}: ProjectTimelineProps) {
  const t = useTranslations('projects')
  const te = useTranslations('enums')
  const locale = useLocale()
  const hasCustomMilestones = Array.isArray(milestones) && milestones.length > 0
  // Payload stores a locale-independent slug; rendering it raw ships English onto /ar.
  const statusLabel = enumLabel(te, 'constructionStatus', completionStatus, t('active'))

  return (
    <div className="w-full flex flex-col gap-6 py-2">
      {/* 1. Progress Bar if constructionProgress is set */}
      {typeof constructionProgress === 'number' && (
        <div className="flex flex-col gap-2 rounded-2xl border border-base-200 bg-base-100 p-4 shadow-sm">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-base-content uppercase tracking-wider">
              {t('constructionProgress')}
            </span>
            <span className="font-bold text-primary font-mono text-sm">
              {constructionProgress}%
            </span>
          </div>
          <div className="w-full bg-base-200 h-2.5 overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-1000 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, constructionProgress))}%` }}
            />
          </div>
          {expectedCompletionDate && (
            <span className="text-[11px] text-base-content/60 mt-1">
              {t('targetHandover')}: <strong className="text-base-content">{expectedCompletionDate}</strong>
            </span>
          )}
        </div>
      )}

      {/* 2. Render Custom Milestones from CMS */}
      {hasCustomMilestones ? (
        <ul className="timeline timeline-vertical lg:timeline-horizontal w-full">
          {milestones.map((step, idx) => {
            const isDone = step.status === 'completed'
            const isCurrent = step.status === 'in_progress'
            const phase = locText(step.phase, locale)
            const title = locText(step.title, locale)
            const timeframe = locText(step.timeframe, locale)
            const description = locText(step.description, locale)

            return (
              <li key={phase || title || idx} className="flex-1">
                {idx > 0 && (
                  <hr className={isDone || isCurrent ? 'bg-primary' : 'bg-base-300'} />
                )}
                <div className="timeline-start text-xs font-mono text-base-content/60 font-semibold mb-1">
                  {phase || `${t('phase')} ${idx + 1}`}
                </div>
                <div className="timeline-middle">
                  {isDone ? (
                    <span className="w-7 h-7 bg-primary text-primary-content flex items-center justify-center shadow-sm">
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
                      <span className="animate-ping absolute inline-flex h-full w-full bg-primary/40 opacity-75" />
                      <span className="relative inline-flex h-6 w-6 bg-primary text-primary-content items-center justify-center shadow-md">
                        <span className="w-2 h-2 bg-white" />
                      </span>
                    </span>
                  ) : (
                    <span className="w-6 h-6 bg-base-200 border-2 border-base-300 flex items-center justify-center text-base-content/40 text-xs font-bold">
                      {idx + 1}
                    </span>
                  )}
                </div>
                <div
                  className={`timeline-end timeline-box rounded-2xl p-4 my-2 border transition-all ${isCurrent
                    ? 'bg-base-100 border-primary/40 shadow-sm ring-1 ring-primary/20'
                    : isDone
                      ? 'bg-base-100/80 border-base-200 opacity-90'
                      : 'bg-base-200/40 border-base-300/60 opacity-60'
                    }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    {timeframe && (
                      <span
                        className={`badge badge-sm font-semibold ${isDone
                          ? 'text-success text-white'
                          : isCurrent
                            ? 'badge-primary text-white'
                            : 'badge-ghost text-base-content/60'
                          }`}
                      >
                        {timeframe}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold font-display text-base-content leading-snug">
                    {title}
                  </h4>
                  {description && (
                    <p className="text-xs text-base-content/70 mt-1 leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>
                {idx < milestones.length - 1 && (
                  <hr className={isDone ? 'bg-primary' : 'bg-base-300'} />
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="p-5 rounded-2xl bg-base-100 border border-base-200 text-xs text-base-content/70 flex items-center gap-3">
          <span className="badge badge-primary badge-outline font-semibold uppercase text-[10px]">
            {statusLabel}
          </span>
          <span>
            {expectedCompletionDate
              ? t('progressWithDate', { date: expectedCompletionDate })
              : t('progressNoDate', { status: statusLabel })}
          </span>
        </div>
      )}
    </div>
  )
}
