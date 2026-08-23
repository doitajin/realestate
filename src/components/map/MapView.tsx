'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import type { MapProvider } from '@/lib/map/settings'

export interface MapViewProps {
  lat: number
  lng: number
  zoom?: number
  height?: number
  provider?: MapProvider
  googleMapsApiKey?: string
  maplibreStyleUrl?: string
  className?: string
}

let leafletIconPatched = false
function patchLeafletIcon(L: typeof import('leaflet')) {
  if (leafletIconPatched) return
  L.Marker.prototype.options.icon = L.icon({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  })
  leafletIconPatched = true
}

function FallbackOsm({ lat, lng, zoom, height }: MapViewProps) {
  const elRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let map: LeafletMap | null = null
    let cancelled = false
    void (async () => {
      const L = (await import('leaflet')).default
      if (cancelled || !elRef.current) return
      patchLeafletIcon(L)
      map = L.map(elRef.current, { center: [lat, lng], zoom: zoom ?? 13 }).addLayer(
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 22,
        }),
      )
      L.marker([lat, lng]).addTo(map)
      setTimeout(() => map?.invalidateSize(), 0)
    })()
    return () => {
      cancelled = true
      map?.remove()
    }
  }, [lat, lng, zoom])

  return (
    <div
      ref={elRef}
      className="map-view"
      style={{ height: height ?? 320, width: '100%', borderRadius: 8, overflow: 'hidden' }}
    />
  )
}

function GoogleMap({ lat, lng, zoom, height, googleMapsApiKey }: MapViewProps) {
  const elRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!elRef.current) return
    let destroyed = false
    // Lazy-load the Google Maps JS API only when this provider is used.
    import('@googlemaps/js-api-loader')
      .then(({ Loader }) => {
        if (destroyed) return
        if (!googleMapsApiKey) return
        const loader: any = new Loader({ apiKey: googleMapsApiKey, version: 'weekly' })
        void loader.load().then((google: any) => {
          if (destroyed || !elRef.current) return
          const map = new google.maps.Map(elRef.current, {
            center: { lat, lng },
            zoom: zoom ?? 13,
          })
          new google.maps.Marker({ position: { lat, lng }, map })
        })
      })
      .catch(() => {
        /* fall through to OSM below */
      })
    return () => {
      destroyed = true
    }
  }, [lat, lng, zoom, googleMapsApiKey])

  if (!googleMapsApiKey) return <FallbackOsm {...{ lat, lng, zoom, height }} />
  return (
    <div
      ref={elRef}
      className="map-view"
      style={{ height: height ?? 320, width: '100%', borderRadius: 8, overflow: 'hidden' }}
    />
  )
}

function MapLibreMap({ lat, lng, zoom, height, maplibreStyleUrl }: MapViewProps) {
  const elRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!elRef.current) return
    let map: any = null
    let destroyed = false
    import('maplibre-gl').then((maplibregl) => {
      if (destroyed || !elRef.current) return
      if (maplibreStyleUrl) {
        map = new maplibregl.Map({
          container: elRef.current,
          style: maplibreStyleUrl,
          center: [lng, lat],
          zoom: zoom ?? 13,
        })
      } else {
        // Raster OSM fallback via MapLibre.
        map = new maplibregl.Map({
          container: elRef.current,
          style: {
            version: 8,
            sources: {
              osm: {
                type: 'raster',
                tiles: ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'],
                tileSize: 256,
                attribution: '© OpenStreetMap contributors',
              },
            },
            layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
          },
          center: [lng, lat],
          zoom: zoom ?? 13,
        })
      }
      new maplibregl.Marker().setLngLat([lng, lat]).addTo(map)
      map.on('load', () => map.resize())
    })
    return () => {
      destroyed = true
      if (map) map.remove()
    }
  }, [lat, lng, zoom, maplibreStyleUrl])

  return (
    <div
      ref={elRef}
      className="map-view"
      style={{ height: height ?? 320, width: '100%', borderRadius: 8, overflow: 'hidden' }}
    />
  )
}

export function MapView(props: MapViewProps) {
  const provider = props.provider ?? 'osm'
  if (provider === 'google') return <GoogleMap {...props} />
  if (provider === 'maplibre') return <MapLibreMap {...props} />
  return <FallbackOsm {...props} />
}
