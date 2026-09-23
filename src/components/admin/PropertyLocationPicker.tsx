'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  Map as LeafletMap,
  Marker as LeafletMarker,
  LatLngExpression,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useForm, useFormFields, ShimmerEffect } from '@payloadcms/ui'
import type { MapSettings } from '@/lib/map/settings'
import { useAdminT } from '@/lib/adminI18n'

async function fetchMapSettings(): Promise<MapSettings | null> {
  try {
    const res = await fetch('/api/globals/site-settings')
    if (!res.ok) return null
    const data = await res.json()
    return (data?.maps as MapSettings) ?? null
  } catch {
    return null
  }
}

export function PropertyLocationPicker() {
  const t = useAdminT()
  const mapElRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<LeafletMarker | null>(null)
  const leafletRef = useRef<typeof import('leaflet') | null>(null)
  const [settings, setSettings] = useState<MapSettings | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  // Leaflet is imported lazily and needs a layout pass, so the container below
  // is an empty box for a moment. Drives the shimmer overlay.
  const [mapReady, setMapReady] = useState(false)
  const geoSupported =
    typeof navigator !== 'undefined' && typeof navigator.geolocation !== 'undefined'

  const { dispatchFields } = useForm()
  const latField = useFormFields(([fields]) => fields.latitude)
  const lngField = useFormFields(([fields]) => fields.longitude)
  const zoomField = useFormFields(([fields]) => fields.mapZoom)

  const writeCoords = useCallback(
    (lat: number, lng: number) => {
      dispatchFields({ type: 'UPDATE', path: 'latitude', value: Number(lat.toFixed(6)) })
      dispatchFields({ type: 'UPDATE', path: 'longitude', value: Number(lng.toFixed(6)) })
    },
    [dispatchFields],
  )

  // Drop or move the pin at the given lat/lng. Reusable by click, current-location, and sync.
  const placeMarker = useCallback(
    (latLng: LatLngExpression) => {
      const map = mapRef.current
      const L = leafletRef.current
      if (!map || !L) return
      if (markerRef.current) {
        markerRef.current.setLatLng(latLng)
      } else {
        const m = L.marker(latLng, { draggable: true }).addTo(map)
        m.on('dragend', () => {
          const ll = m.getLatLng()
          writeCoords(ll.lat, ll.lng)
        })
        markerRef.current = m
      }
    },
    [writeCoords],
  )

  // Named `handleUseMyLocation`, not `useMyLocation` — a plain event handler
  // must not look like a React hook.
  const handleUseMyLocation = () => {
    setGeoError(null)
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError(t('admin.locationPicker.geoUnsupported'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { latitude, longitude } = pos.coords
        const map = mapRef.current
        if (map) {
          const z = Math.max(map.getZoom(), 15)
          map.setView([latitude, longitude], z)
        }
        placeMarker([latitude, longitude])
        writeCoords(latitude, longitude)
      },
      (err) => {
        setLocating(false)
        setGeoError(
          err.code === 1
            ? t('admin.locationPicker.permissionDenied')
            : err.code === 2
              ? t('admin.locationPicker.unavailable')
              : err.code === 3
                ? t('admin.locationPicker.timeout')
                : t('admin.locationPicker.couldNotGet'),
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
  }

  const clearPin = () => {
    markerRef.current?.remove()
    markerRef.current = null
    dispatchFields({ type: 'UPDATE', path: 'latitude', value: null })
    dispatchFields({ type: 'UPDATE', path: 'longitude', value: null })
    setGeoError(null)
  }

  const lat = typeof latField?.value === 'number' ? latField.value : undefined
  const lng = typeof lngField?.value === 'number' ? lngField.value : undefined
  const zoom =
    typeof zoomField?.value === 'number' ? zoomField.value : settings && 'defaultZoom' in settings ? settings.defaultZoom : 12

  const defaultLat = settings?.defaultCenterLat ?? 23.588
  const defaultLng = settings?.defaultCenterLng ?? 58.405

  // Load default center/zoom from Site Settings.
  useEffect(() => {
    void fetchMapSettings().then(setSettings)
  }, [])

  // Detect geolocation support after mount (avoids SSR hydration mismatch).
  // (handled via render-time `typeof navigator` check above)

  // Initialise the Leaflet map (client-only — Leaflet touches `window`).
  useEffect(() => {
    let cancelled = false

    void (async () => {
      const L = (await import('leaflet')).default
      if (cancelled || !mapElRef.current) return
      leafletRef.current = L

      // Fix Leaflet's default marker icon path under bundlers.
      L.Marker.prototype.options.icon = L.icon({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      })

      const curLat = typeof latField?.value === 'number' ? latField.value : undefined
      const curLng = typeof lngField?.value === 'number' ? lngField.value : undefined
      const center: LatLngExpression =
        curLat !== undefined && curLng !== undefined ? [curLat, curLng] : [defaultLat, defaultLng]

      const map = L.map(mapElRef.current, { center, zoom }).addLayer(
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 22,
        }),
      )
      mapRef.current = map
      if (!cancelled) setMapReady(true)

      if (curLat !== undefined && curLng !== undefined) placeMarker([curLat, curLng])

      map.on('click', (e) => {
        placeMarker(e.latlng)
        writeCoords(e.latlng.lat, e.latlng.lng)
      })

      setTimeout(() => map.invalidateSize(), 0)
    })()

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
      markerRef.current = null
      leafletRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the marker in sync when the lat/lng number inputs are changed directly.
  useEffect(() => {
    const map = mapRef.current
    const L = leafletRef.current
    if (!map || !L || lat === undefined || lng === undefined) return
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    } else {
      markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(map)
    }
    map.setView([lat, lng], map.getZoom())
  }, [lat, lng])

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-sm btn-outline"
          onClick={handleUseMyLocation}
          disabled={!geoSupported || locating}
          title={
            geoSupported
              ? t('admin.locationPicker.useMyLocationTitle')
              : t('admin.locationPicker.geoUnavailableTitle')
          }
        >
          {locating ? t('admin.locationPicker.locating') : t('admin.locationPicker.useMyLocation')}
        </button>
        <button type="button" className="btn btn-sm btn-outline" onClick={clearPin}>
          {t('admin.locationPicker.clearPin')}
        </button>
      </div>
      <p className="field-description">{t('admin.locationPicker.help')}</p>
      {geoError && (
        <p className="field-error">{geoError}</p>
      )}
      <div className="relative mt-1">
        <div
          ref={mapElRef}
          className="h-[360px] w-full overflow-hidden rounded-xl"
          aria-label={t('admin.locationPicker.mapAria')}
        />
        {/* Leaflet has not painted yet — cover the empty container so the field
            does not read as "broken map". Sits behind the ref div's own box, so
            the 360px slot is reserved either way. */}
        {!mapReady && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
            aria-hidden
          >
            <ShimmerEffect height="100%" />
          </div>
        )}
      </div>
    </div>
  )
}
