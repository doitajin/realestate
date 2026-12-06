'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { formatCompactOMR, pick } from '@/lib/format'
import type { Locale, Property } from '@/lib/types'

export function OsmPropertyMap({
  properties,
  locale,
  selectedId,
  hoveredId = null,
  onSelect,
  heightClass = 'h-[420px]',
}: {
  properties: Property[]
  locale: Locale
  selectedId: number | null
  hoveredId?: number | null
  onSelect?: (id: number) => void
  heightClass?: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<import('leaflet').Map | null>(null)
  const markersRef = useRef<Map<number, import('leaflet').Marker>>(new Map())

  useEffect(() => {
    let cancelled = false

    async function mountMap() {
      if (!containerRef.current) return
      const L = await import('leaflet')

      if (!document.getElementById('op-leaflet-css')) {
        const link = document.createElement('link')
        link.id = 'op-leaflet-css'
        link.rel = 'stylesheet'
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        document.head.appendChild(link)
      }

      if (cancelled || !containerRef.current) return

      if (!mapRef.current) {
        const centerLat = properties[0]?.latitude || 23.588
        const centerLng = properties[0]?.longitude || 58.382
        const map = L.map(containerRef.current, {
          center: [centerLat, centerLng],
          zoom: properties.length === 1 ? 13 : 11,
          scrollWheelZoom: false,
        })

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 18,
        }).addTo(map)

        mapRef.current = map
      }

      const map = mapRef.current
      markersRef.current.forEach((m) => m.remove())
      markersRef.current.clear()

      const bounds: [number, number][] = []
      properties.forEach((p) => {
        const active = selectedId === p.id || hoveredId === p.id
        const label = formatCompactOMR(p.price, locale)
        const icon = L.divIcon({
          className: 'op-leaflet-pin',
          html: `<div style="padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.22);border:1px solid ${
            active ? '#c6a664' : '#ffffff'
          };background:${active ? '#c6a664' : '#146356'};color:${active ? '#0f172a' : '#ffffff'};transform:${
            active ? 'scale(1.08)' : 'scale(1)'
          };transition:transform 150ms ease;">${label}</div>`,
        })
        const marker = L.marker([p.latitude, p.longitude], { icon }).addTo(map)
        if (onSelect) {
          marker.on('click', () => onSelect(p.id))
        }
        markersRef.current.set(p.id, marker)
        bounds.push([p.latitude, p.longitude])
      })

      if (bounds.length > 1 && !selectedId && !hoveredId) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 })
      }
    }

    void mountMap()
    return () => {
      cancelled = true
    }
  }, [hoveredId, locale, onSelect, properties, selectedId])

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  const selectedProperty = properties.find((p) => p.id === selectedId) || properties[0]

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)]">
      <div ref={containerRef} className={`${heightClass} w-full bg-slate-100 dark:bg-slate-900`} />
      {selectedProperty && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--op-border)] px-5 py-3.5">
          <div>
            <div className="text-xs font-medium text-[var(--op-muted)]">
              {pick(selectedProperty.locationName, locale)} ·{' '}
              <span className="font-mono tabular-nums">{selectedProperty.reference}</span>
            </div>
            <div className="mt-0.5 text-sm font-bold text-[var(--op-text)]">
              {pick(selectedProperty.title, locale)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular-nums text-sm font-extrabold text-[var(--op-primary)]">
              {formatCompactOMR(selectedProperty.price, locale)}
            </span>
            <Link
              href={`/properties/${selectedProperty.slug}`}
              className="whitespace-nowrap rounded-lg bg-[#146356] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0f4d42]"
            >
              {locale === 'ar' ? 'عرض العقار' : 'View Property'}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
