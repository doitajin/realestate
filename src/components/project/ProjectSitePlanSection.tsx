import React from 'react'
import Image from 'next/image'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { FaMapLocationDot } from 'react-icons/fa6'

export function ProjectSitePlanSection({ masterPlanUrl, name }: { masterPlanUrl: string; name: string }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Eyebrow>Master Layout</Eyebrow>
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Master Site Plan</h2>
      </div>
      <div className="overflow-hidden rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
        <div className="rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-2">
          <a href={masterPlanUrl} target="_blank" rel="noreferrer" className="group relative block">
            <Image
              src={masterPlanUrl}
              alt={`${name} Master Plan`}
              width={1200}
              height={800}
              className="h-auto max-h-[500px] w-full rounded-xl object-contain"
            />
            <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-black/40 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
              <FaMapLocationDot /> Click to View Full Resolution Site Plan
            </div>
          </a>
        </div>
      </div>
    </section>
  )
}
