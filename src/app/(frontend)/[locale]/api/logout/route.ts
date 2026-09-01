import { NextResponse } from 'next/server'

export const POST = async () => {
  const res = NextResponse.redirect(
    new URL('/login', process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'),
    { status: 303 },
  )
  // Clear the Payload auth cookie (collection is `users`).
  res.cookies.delete('payload-token')
  return res
}
