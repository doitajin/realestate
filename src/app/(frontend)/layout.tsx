import React from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import './styles.css'

export const metadata = {
  description: 'Find properties for sale and rent in Oman.',
  title: 'Real Estate Portal — Oman',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" dir="ltr">
      <body>
        <ExtensionHydrationFix />
        <Header />
        <main className="container">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
