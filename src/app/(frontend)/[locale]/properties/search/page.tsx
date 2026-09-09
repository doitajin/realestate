import { PropertySearchResults } from '@/components/PropertySearchResults'
import { buildPageMetadata } from '@/lib/siteSettings'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'properties-search', path: '/properties/search', locale })
}

export default function PropertiesSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <PropertySearchResults searchParams={searchParams} />
}