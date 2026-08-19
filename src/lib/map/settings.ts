import { getPayload } from 'payload'
import config from '@/payload.config'
import type { SiteSetting } from '@/payload-types'

export type MapProvider = 'osm' | 'google' | 'maplibre'

export interface MapSettings {
  provider: MapProvider
  googleMapsApiKey?: string
  maplibreStyleUrl?: string
  defaultCenterLat: number
  defaultCenterLng: number
  defaultZoom: number
}

const FALLBACK: MapSettings = {
  provider: 'osm',
  defaultCenterLat: 23.588,
  defaultCenterLng: 58.405,
  defaultZoom: 12,
}

/**
 * Reads the `maps` group from the `site-settings` global.
 * Used by the admin location picker (default center/zoom) and the public MapView.
 */
export async function getMapSettings(): Promise<MapSettings> {
  try {
    const payload = await getPayload({ config: await config })
    const settings = (await payload.findGlobal({
      slug: 'site-settings',
    })) as SiteSetting | null

    const maps = settings?.maps
    if (!maps) return FALLBACK

    return {
      provider: (maps.provider as MapProvider) ?? 'osm',
      googleMapsApiKey: maps.googleMapsApiKey ?? undefined,
      maplibreStyleUrl: maps.maplibreStyleUrl ?? undefined,
      defaultCenterLat: maps.defaultCenterLat ?? FALLBACK.defaultCenterLat,
      defaultCenterLng: maps.defaultCenterLng ?? FALLBACK.defaultCenterLng,
      defaultZoom: maps.defaultZoom ?? FALLBACK.defaultZoom,
    }
  } catch {
    return FALLBACK
  }
}
