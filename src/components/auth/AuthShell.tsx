import Link from 'next/link'
import React from 'react'

export function AuthShell({
  brand,
  children,
}: {
  brand?: React.ReactNode
  children: React.ReactNode
}) {
  if (brand) {
    return (
      <div className="grid min-h-screen lg:grid-cols-2">
        {brand}
        <main className="flex min-h-screen items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6 flex items-center justify-between lg:hidden">
              <span className="font-display text-xl font-semibold tracking-tight">
                RealEstate<span className="text-primary opacity-70">.om</span>
              </span>
            </div>
            {children}
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-0.5 font-display text-xl font-semibold tracking-tight"
        >
          RealEstate<span className="text-primary opacity-70">.om</span>
        </Link>
        {children}
      </div>
    </div>
  )
}
