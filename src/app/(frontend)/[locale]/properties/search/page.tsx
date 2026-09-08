import { PropertySearchResults } from '@/components/PropertySearchResults'
import { buildPageMetadata } from '@/lib/siteSettings'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({ key: 'properties-search' })
}

export default function PropertiesSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <PropertySearchResults searchParams={searchParams} />
}