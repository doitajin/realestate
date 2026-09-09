import { PropertySearchResults } from '@/components/PropertySearchResults'
import { buildPageMetadata } from '@/lib/siteSettings'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'properties', path: '/properties', locale })
}

export default function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <PropertySearchResults searchParams={searchParams} />
}