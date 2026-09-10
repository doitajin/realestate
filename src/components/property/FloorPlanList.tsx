import React from 'react'
import Image from 'next/image'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { FaBed, FaBath, FaRulerCombined, FaArrowUpRightFromSquare } from 'react-icons/fa6'

export type FloorPlanItem = {
  id?: string | number
  title?: string
  imageUrl?: string | null
  isPdf?: boolean
  beds?: number
  baths?: number
  areaText?: string
  floor?: string
  priceLabel?: string
}

export function FloorPlanList({ items }: { items: FloorPlanItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>Floor Plans &amp; Layouts</Eyebrow>
        <h2>Architectural Blueprints</h2>
        <p className="text-sm text-base-content/70">
          Detailed spatial specifications, room configurations, and dimension layouts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {items.map((plan, idx) => (
          <div
            key={plan.id ?? idx}
            className="flex flex-col rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5"
          >
            <div className="flex flex-1 flex-col justify-between gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
              {plan.imageUrl ? (
                <a
                  href={plan.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-base-200 bg-base-200 p-2"
                >
                  {plan.isPdf ? (
                    <iframe src={plan.imageUrl} title={plan.title} className="h-full w-full border-0" />
                  ) : (
                    <Image
                      src={plan.imageUrl}
                      alt={plan.title || 'Floor plan layout'}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-contain transition-transform group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-2xl bg-black/40 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <FaArrowUpRightFromSquare /> Click to View Full Size
                  </div>
                </a>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-base-200 bg-base-200/60 text-base-content/50">
                  <FaRulerCombined className="text-3xl opacity-60" />
                  <span className="text-xs font-semibold">Layout Blueprint</span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <h3 className="font-display text-base font-bold text-base-content">{plan.title}</h3>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-base-content/70">
                  {typeof plan.beds === 'number' && (
                    <span className="flex items-center gap-1.5">
                      <FaBed className="text-primary" /> {plan.beds} Beds
                    </span>
                  )}
                  {typeof plan.baths === 'number' && (
                    <span className="flex items-center gap-1.5">
                      <FaBath className="text-primary" /> {plan.baths} Baths
                    </span>
                  )}
                  {plan.areaText && (
                    <span className="flex items-center gap-1.5">
                      <FaRulerCombined className="text-primary" /> {plan.areaText}
                    </span>
                  )}
                  {plan.floor && <span className="badge badge-sm badge-ghost text-[11px]">{plan.floor}</span>}
                </div>

                {plan.priceLabel && (
                  <div className="flex items-center justify-between border-t border-base-200 pt-3 text-xs">
                    <span className="text-base-content/60">Starting From</span>
                    <span className="font-display text-sm font-bold text-primary">{plan.priceLabel}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
