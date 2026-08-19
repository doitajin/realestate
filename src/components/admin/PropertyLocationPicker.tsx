'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  Map as LeafletMap,
  Marker as LeafletMarker,
  LatLngExpression,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useForm, useFormFields } from '@payloadcms/ui'
import type { MapSettings } from '@/lib/map/settings'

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
  const mapElRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<LeafletMarker | null>(null)
  const leafletRef = useRef<typeof import('leaflet') | null>(null)
  const [settings, setSettings] = useState<MapSettings | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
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

  const useMyLocation = () => {
    setGeoError(null)
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not supported by this browser.')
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
            ? 'Location permission denied.'
            : err.code === 2
              ? 'Location unavailable.'
              : err.code === 3
                ? 'Location request timed out.'
                : 'Could not get your location.',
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
    <div className="property-location-picker">
      <div className="map-picker-toolbar" style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={!geoSupported || locating}
          title={geoSupported ? 'Use my current location' : 'Geolocation not available'}
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--theme-elevation-200, #ccc)',
            background: 'var(--theme-bg, #fff)',
            cursor: geoSupported && !locating ? 'pointer' : 'not-allowed',
          }}
        >
          {locating ? 'Locating…' : 'Use my location'}
        </button>
        <button
          type="button"
          onClick={clearPin}
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--theme-elevation-200, #ccc)',
            background: 'var(--theme-bg, #fff)',
            cursor: 'pointer',
          }}
        >
          Clear pin
        </button>
      </div>
      <p className="field-description">
        Click the map to drop a pin, drag to adjust, or use your current location. Coordinates are
        written to the Latitude / Longitude fields above.
      </p>
      {geoError && (
        <p className="field-error" style={{ color: 'var(--theme-error, #c00)', margin: '4px 0' }}>
          {geoError}
        </p>
      )}
      <div
        ref={mapElRef}
        style={{ height: 360, width: '100%', borderRadius: 8, overflow: 'hidden', marginTop: 4 }}
        aria-label="Property location map"
      />
    </div>
  )
}
