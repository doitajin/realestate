import type { Metadata } from 'next'
import { IBM_Plex_Sans_Arabic, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { PortalProvider } from '@/components/PortalProvider'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
})

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Oman Property — Real Estate Portal',
    template: '%s | Oman Property',
  },
  description:
    'Browse verified villas, apartments, and master developments across Oman from licensed advisors and trusted developers.',
  openGraph: {
    title: 'Oman Property — Real Estate Portal',
    description:
      'Browse verified villas, apartments, and master developments across Oman from licensed advisors and trusted developers.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${ibmPlexArabic.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <PortalProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </PortalProvider>
      </body>
    </html>
  )
}
