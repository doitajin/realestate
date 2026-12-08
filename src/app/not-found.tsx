import Link from 'next/link'

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-base-100 px-4 text-center text-base-content">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">404</p>
        <h1 className="mt-2 text-3xl font-bold">Page not found</h1>
        <p className="mt-2 max-w-md text-sm text-base-content/70">
          The page or listing you requested does not exist or is no longer available.
        </p>
        <Link href="/en" className="btn btn-primary btn-sm mt-6">
          Return home
        </Link>
      </body>
    </html>
  )
}
