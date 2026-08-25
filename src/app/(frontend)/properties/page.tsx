import { PropertySearchResults } from '@/components/PropertySearchResults'

export default function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <main className="bg-base-100 min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <PropertySearchResults searchParams={searchParams} />
      </div>
    </main>
  )
}