import React from 'react'
import { Reveal } from '@/components/Reveal'
import { getSiteBrand } from '@/lib/siteSettings'

const TESTIMONIALS = [
  {
    quote:
      '{brand} made purchasing our villa in Al Mouj a seamless experience. The listings are 100% genuine and the agent’s transparency was refreshing.',
    author: 'Tariq Al-Said',
    role: 'Private Investor',
    location: 'Muscat',
  },
  {
    quote:
      'The only platform in Oman where we didn’t waste time on stale or duplicate listings. Every detail, from the size to the title deed, was completely verified.',
    author: 'Sarah Harrison',
    role: 'Expatriate Homeowner',
    location: 'Jebel Sifah',
  },
  {
    quote:
      'As a property owner, listing with them was the best decision. Their focus on luxury standards and certified advisors attracted qualified buyers within weeks.',
    author: 'Faisal Al-Balushi',
    role: 'Developer',
    location: 'Qurum',
  },
]

export async function TestimonialsSection() {
  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'
  return (
    <section className="bg-base-200/40 py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col items-center text-center">
            <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <span className="h-px w-6 bg-primary/60" />
              Trusted in the Sultanate
            </span>
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">What Our Clients Say</h2>
            <p className="mt-2 max-w-2xl text-sm text-base-content/70">
              We guide families, investors, and expatriates to find their ideal residences across Muscat and
              coastal Oman.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item, i) => (
            <Reveal key={item.author} delay={item.author === 'Sarah Harrison' ? 100 : i * 50}>
              <div className="card h-full bg-base-100 shadow-sm ring-1 ring-base-300/60">
                <div className="card-body flex flex-col justify-between gap-6">
                  <p className="text-sm leading-relaxed text-base-content/80 italic">&ldquo;{item.quote.replace('{brand}', brand)}&rdquo;</p>
                  <div className="flex items-center gap-3 border-t border-base-200/50 pt-4">
                    <div className="avatar placeholder">
                      <div className="flex h-9 w-9 items-center justify-center bg-primary text-sm font-bold text-primary-content">
                        {item.author[0]}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold leading-none text-base-content">{item.author}</h4>
                      <span className="mt-1 block text-xs text-base-content/60">
                        {item.role} · {item.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Trust Badges Bar */}
        <Reveal delay={120}>
          <div className="flex flex-wrap items-center justify-center gap-8 border-t border-base-200 pt-8 md:gap-12">
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-base-content">RERA Certified Broker</span>
                <span className="block text-[10px] text-base-content/60">License No. 1042/2026</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-base-content">100% Title Deed Audited</span>
                <span className="block text-[10px] text-base-content/60">Verified Property Authenticity</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-base-content">Sultanate Premier Agency</span>
                <span className="block text-[10px] text-base-content/60">Excellence in Omani Real Estate</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
