export interface PublicPropertyDTO {
  id: string
  reference?: string
  title: string
  slug: string
  shortDescription?: string
  purpose: 'sale' | 'rent'
  propertyType: { id: string; name: string; slug: string } | null
  status: string
  price: number
  currency: string
  pricePeriod?: string
  bedrooms?: number
  bathrooms?: number
  area?: number
  location: { id: string; name: string; slug: string } | null
  primaryImage?: { url: string; alt?: string } | null
  agent?: { id: string; name: string; slug?: string } | null
  featured: boolean
  publishedAt?: string
  /** Straight-line distance from the search origin in metres (only set during geo/radius searches). Never exposes raw coordinates. */
  distance?: number
}

export interface PropertySearchParams {
  purpose?: string
  propertyType?: string
  location?: string
  project?: string
  developer?: string
  assignedAgent?: string
  minPrice?: number
  maxPrice?: number
  bedrooms?: number
  bathrooms?: number
  minArea?: number
  furnished?: string
  amenities?: string[]
  sort?: string
  page?: number
  limit?: number
  /** Geo origin latitude (decimal degrees). Enables radius/distance search when paired with `lng`. */
  lat?: number
  /** Geo origin longitude (decimal degrees). */
  lng?: number
  /** Search radius in metres from the origin. Defaults to 5000 m when `lat`/`lng` are provided without an explicit radius. */
  radius?: number
}

export interface PropertySearchResult {
  docs: PublicPropertyDTO[]
  totalDocs: number
  totalPages: number
  page: number
  limit: number
}
