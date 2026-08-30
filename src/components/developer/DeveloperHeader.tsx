import React from 'react'
import { FaPhone, FaEnvelope, FaGlobe, FaShieldHalved } from 'react-icons/fa6'

export function DeveloperHeader({
  developerName,
  developerLogo,
  developerPhone,
  developerEmail,
  developerWebsite,
  projectCount,
}: {
  developerName: string
  developerLogo?: string | null
  developerPhone?: string | null
  developerEmail?: string | null
  developerWebsite?: string | null
  projectCount?: number
}) {
  return (
    <header className="flex flex-col gap-6 border-b border-base-200 pb-8 md:flex-row md:items-center md:justify-between">
      <div className="flex items-start gap-5 sm:items-center">
        {developerLogo ? (
          <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-base-200 bg-base-100 p-3 shadow-sm sm:h-24 sm:w-24">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={developerLogo} alt={developerName} className="h-full w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-2xl font-bold text-primary sm:h-24 sm:w-24">
            {developerName.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline gap-1 text-xs font-semibold text-primary">
              <FaShieldHalved className="text-[10px]" /> Verified Master Developer
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-base-content sm:text-4xl">
            {developerName}
          </h1>
          <p className="text-sm text-base-content/60">
            {projectCount} Active {projectCount === 1 ? 'Community Project' : 'Community Projects'} in Oman
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {developerPhone && (
          <a
            href={`tel:${developerPhone}`}
            className="btn btn-sm rounded-xl border-base-300 btn-outline text-xs font-semibold sm:btn-md sm:text-sm gap-2"
          >
            <FaPhone className="text-primary" />
            <span>{developerPhone}</span>
          </a>
        )}
        {developerEmail && (
          <a
            href={`mailto:${developerEmail}`}
            className="btn btn-sm rounded-xl border-base-300 btn-outline text-xs font-semibold sm:btn-md sm:text-sm gap-2"
          >
            <FaEnvelope className="text-primary" />
            <span>Email Partner</span>
          </a>
        )}
        {developerWebsite && (
          <a
            href={developerWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm rounded-xl text-xs font-semibold sm:btn-md sm:text-sm btn-primary gap-2"
          >
            <FaGlobe className="text-white" />
            <span>Visit Website ↗</span>
          </a>
        )}
      </div>
    </header>
  )
}
