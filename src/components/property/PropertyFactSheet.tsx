import React from 'react'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { FaLayerGroup, FaBuilding } from 'react-icons/fa6'

export type FactRow = { label: string; value: string }

export function PropertyFactSheet({ specs, rooms }: { specs: FactRow[]; rooms: FactRow[] }) {
  if (specs.length === 0 && rooms.length === 0) return null
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>Specifications</Eyebrow>
        <h2>Property Details &amp; Features</h2>
        <p className="text-sm text-base-content/70">
          Full technical, spatial, and building specifications for this listing.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {specs.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-base-200 bg-base-100 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
              <FaLayerGroup className="text-primary" /> Unit Specifications
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              {specs.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex justify-between ${i < specs.length - 1 ? 'border-b border-base-200/50 py-1' : 'py-1'}`}
                >
                  <span className="text-base-content/60">{row.label}</span>
                  <span className="font-semibold text-base-content">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rooms.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-base-200 bg-base-100 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
              <FaBuilding className="text-primary" /> Rooms &amp; Building Details
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              {rooms.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex justify-between ${i < rooms.length - 1 ? 'border-b border-base-200/50 py-1' : 'py-1'}`}
                >
                  <span className="text-base-content/60">{row.label}</span>
                  <span className="font-semibold text-base-content">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
