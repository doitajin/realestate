import { PropertySearchResults } from '@/components/PropertySearchResults'

export default function PropertiesSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <PropertySearchResults searchParams={searchParams} />
}
