import { PropertySearchResults } from '@/components/PropertySearchResults'

export default function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <PropertySearchResults searchParams={searchParams} />
}
