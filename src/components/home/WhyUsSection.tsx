import Link from 'next/link'
import React from 'react'
import { Reveal } from '@/components/Reveal'

export function WhyUsSection({ totalListings }: { totalListings: number }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid items-stretch overflow-hidden rounded-box border border-base-200 bg-base-100 shadow-sm ring-1 ring-base-300/60 lg:grid-cols-2">
        <Reveal className="flex flex-col justify-center gap-6 p-8 md:p-12">
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-base-content md:text-4xl">
            A Calmer, Verified Way to Find a Home in Oman
          </h2>
          <p className="max-w-prose text-base text-base-content/70">
            Every listing is independently checked, every agent is licensed, and every neighbourhood is mapped.
            Search without noise, tour with confidence, and secure your new home with complete peace of mind.
          </p>
          <ul className="flex flex-col gap-4">
            {[
              ['100% Verified Listings', 'Each property is vetted for title authenticity and pricing accuracy before going live.'],
              ['Licensed Local Advisors', 'Connect directly with certified property specialists with in-depth neighbourhood expertise.'],
              ['Real-Time Instant Alerts', 'Receive curated notifications the moment a property matching your criteria enters the market.'],
            ].map(([t, d]) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-success/15 text-success" aria-hidden>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <div>
                  <span className="block font-semibold text-base-content">{t}</span>
                  <span className="block text-sm text-base-content/70">{d}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="block text-4xl font-bold leading-none text-primary">{totalListings.toLocaleString()}+</span>
            <span className="block text-sm text-base-content/60">verified properties active across Oman</span>
          </div>
          <div className="card-actions">
            <Link href="/properties" className="btn btn-primary">
              Explore Available Properties →
            </Link>
          </div>
        </Reveal>
        <Reveal delay={120} className="relative min-h-[280px] bg-base-200 lg:min-h-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/interior-living.png"
            alt="Bright minimalist living room in a modern Oman apartment with sea views"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-base-100/30 via-transparent to-transparent" />
        </Reveal>
      </div>
    </section>
  )
}
