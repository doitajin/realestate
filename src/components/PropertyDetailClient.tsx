'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  FileText,
  Heart,
  Layers,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatArea, formatDate, formatOMR, mediaUrl, pick } from '@/lib/format'
import type { AgentProfile, Developer, Project, Property, ReviewItem } from '@/lib/types'
import { OsmPropertyMap } from './OsmPropertyMap'
import { usePortal } from './PortalProvider'
import { PropertyCard } from './PropertyCard'

interface PropertyDetailClientProps {
  property: Property
  agent?: AgentProfile
  project?: Project
  developer?: Developer
  initialReviews: ReviewItem[]
  similarProperties: Property[]
}

export function PropertyDetailClient({
  property,
  agent,
  project,
  developer,
  initialReviews,
  similarProperties,
}: PropertyDetailClientProps) {
  const { locale, activeUser, favoriteIds, toggleFavorite, showToast, t } = usePortal()
  const isSaved = favoriteIds.includes(property.id)
  const [selectedImage, setSelectedImage] = useState(0)
  const [sidebarTab, setSidebarTab] = useState<'viewing' | 'enquiry'>('viewing')
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null)

  // Viewing form state
  const [viewingDate, setViewingDate] = useState('2026-12-15')
  const [viewingTime, setViewingTime] = useState('11:00')
  const [viewingNotes, setViewingNotes] = useState('')
  const [viewingSubmitting, setViewingSubmitting] = useState(false)
  const [viewingRef, setViewingRef] = useState<string | null>(null)

  // Enquiry form state
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [preferredContact, setPreferredContact] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp')
  const [message, setMessage] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(true)
  const [enquirySubmitting, setEnquirySubmitting] = useState(false)
  const [enquiryRef, setEnquiryRef] = useState<string | null>(null)

  useEffect(() => {
    if (!activeUser) return
    const nameValue = pick(activeUser.name, locale)
    queueMicrotask(() => {
      setGuestName((prev) => prev || nameValue)
      setGuestEmail((prev) => prev || activeUser.email)
      setGuestPhone((prev) => prev || activeUser.phone || '')
    })
  }, [activeUser, locale])

  // Reviews state
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')

  const handleViewingSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeUser) {
      showToast(
        locale === 'ar'
          ? 'يرجى تسجيل الدخول لجدولة معاينة خاصة'
          : 'Please sign in to schedule a private viewing',
        'info',
      )
      return
    }
    setViewingSubmitting(true)
    try {
      const res = await fetch('/api/viewings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: property.id,
          requestedDate: viewingDate,
          requestedTime: viewingTime,
          customerNotes: viewingNotes,
        }),
      })
      const data = (await res.json()) as { viewing?: { reference: string }; error?: string }
      if (res.ok && data.viewing) {
        setViewingRef(data.viewing.reference)
        setViewingNotes('')
        showToast(t.property.viewingSuccess.replace('{ref}', data.viewing.reference))
      } else {
        showToast(data.error || 'Could not request viewing', 'error')
      }
    } finally {
      setViewingSubmitting(false)
    }
  }

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnquirySubmitting(true)
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: property.id,
          guestName,
          guestEmail,
          guestPhone,
          preferredContactMethod: preferredContact,
          message:
            message.trim() ||
            `Requesting floor plan and full dossier for ${property.reference}.`,
          consentAccepted,
        }),
      })
      const data = (await res.json()) as { enquiry?: { reference: string }; error?: string }
      if (res.ok && data.enquiry) {
        setEnquiryRef(data.enquiry.reference)
        setMessage('')
        showToast(t.property.enquirySuccess.replace('{ref}', data.enquiry.reference))
      } else {
        showToast(data.error || 'Could not submit enquiry', 'error')
      }
    } finally {
      setEnquirySubmitting(false)
    }
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeUser) {
      showToast(locale === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please sign in to submit a review', 'info')
      return
    }
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'property',
        targetId: property.id,
        overall: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      }),
    })
    const data = (await res.json()) as { error?: string }
    if (res.ok) {
      setReviewTitle('')
      setReviewComment('')
      setShowReviewForm(false)
      showToast(
        locale === 'ar'
          ? 'تم إرسال تقييمك للمراجعة من قبل الإدارة'
          : 'Review submitted for admin moderation',
      )
    } else {
      showToast(data.error || 'Unable to submit review', 'error')
    }
  }

  const handleHelpful = async (reviewId: number) => {
    if (!activeUser) {
      showToast(locale === 'ar' ? 'يرجى تسجيل الدخول للتصويت' : 'Sign in to vote helpful', 'info')
      return
    }
    const res = await fetch('/api/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: reviewId, action: 'helpful' }),
    })
    const data = (await res.json()) as { review?: ReviewItem; error?: string }
    if (res.ok && data.review) {
      const updatedReview = data.review
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? updatedReview : r)))
    } else {
      showToast(data.error || 'Unable to vote', 'error')
    }
  }

  const docs = property.documents || []

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--op-muted)]">
        <Link href="/" className="hover:text-[var(--op-primary)]">
          {t.brandName}
        </Link>
        <span>/</span>
        <Link href="/properties" className="hover:text-[var(--op-primary)]">
          {t.nav.properties}
        </Link>
        <span>/</span>
        <Link href={`/locations/${property.locationSlug}`} className="hover:text-[var(--op-primary)]">
          {pick(property.locationName, locale)}
        </Link>
        <span>/</span>
        <span className="font-mono text-[var(--op-text)]">{property.reference}</span>
      </nav>

      {/* Main 2-column layout */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-8 lg:col-span-8">
          {/* Gallery */}
          <div className="overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
              <Image
                src={mediaUrl(property.images[selectedImage] || property.images[0])}
                alt={pick(property.title, locale)}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute top-3 start-3 flex gap-2">
                <span className="rounded-lg bg-[#146356] px-3 py-1 text-xs font-semibold text-white">
                  {property.purpose === 'rent' ? t.property.rent : t.property.sale}
                </span>
                <span className="rounded-lg bg-slate-900/75 px-3 py-1 font-mono text-xs text-white backdrop-blur">
                  {property.reference}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(property.id)}
                className="absolute top-3 end-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm"
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span>{isSaved ? t.property.savedFavorite : t.property.saveFavorite}</span>
              </button>
            </div>

            {property.images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {property.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition ${
                      selectedImage === idx
                        ? 'border-[var(--op-primary)]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={mediaUrl(img)}
                      alt={`View ${idx + 1}`}
                      fill
                      sizes="180px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Highlights */}
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--op-primary)]">
              <span>{t.enums[property.propertyType]}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {pick(property.locationName, locale)}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-extrabold text-[var(--op-text)] sm:text-3xl">
              {pick(property.title, locale)}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[var(--op-muted)]">
              {pick(property.description, locale)}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--op-border)] pt-5 sm:grid-cols-4">
              {property.bedrooms !== null && (
                <div className="rounded-xl bg-[var(--op-bg)] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--op-muted)]">
                    <BedDouble className="h-4 w-4 text-[var(--op-primary)]" />
                    {t.property.beds}
                  </div>
                  <div className="mt-1 tabular-nums text-lg font-bold text-[var(--op-text)]">
                    {property.bedrooms}
                  </div>
                </div>
              )}
              {property.bathrooms !== null && (
                <div className="rounded-xl bg-[var(--op-bg)] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--op-muted)]">
                    <Bath className="h-4 w-4 text-[var(--op-primary)]" />
                    {t.property.baths}
                  </div>
                  <div className="mt-1 tabular-nums text-lg font-bold text-[var(--op-text)]">
                    {property.bathrooms}
                  </div>
                </div>
              )}
              <div className="rounded-xl bg-[var(--op-bg)] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[var(--op-muted)]">
                  <Maximize2 className="h-4 w-4 text-[var(--op-primary)]" />
                  {t.property.area}
                </div>
                <div className="mt-1 tabular-nums text-lg font-bold text-[var(--op-text)]">
                  {formatArea(property.areaSqm, locale)}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--op-bg)] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[var(--op-muted)]">
                  <Calendar className="h-4 w-4 text-[var(--op-primary)]" />
                  {t.property.yearBuilt}
                </div>
                <div className="mt-1 tabular-nums text-lg font-bold text-[var(--op-text)]">
                  {property.yearBuilt || '2024'}
                </div>
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--op-muted)]">
              — {t.property.specifications}
            </div>
            <h2 className="mt-1 text-xl font-bold text-[var(--op-text)]">{t.property.detailsTitle}</h2>
            <p className="mt-1 text-sm text-[var(--op-muted)]">{t.property.detailsSub}</p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--op-border)] p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--op-text)]">
                  <Layers className="h-4 w-4 text-[var(--op-primary)]" />
                  {t.property.unitSpecs}
                </h3>
                <dl className="mt-3 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--op-muted)]">{t.property.furnishing}</dt>
                    <dd className="font-semibold text-[var(--op-text)]">{t.enums[property.furnishing]}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--op-muted)]">{t.property.orientation}</dt>
                    <dd className="font-semibold text-[var(--op-text)]">{t.enums[property.orientation]}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--op-muted)]">{t.property.view}</dt>
                    <dd className="text-end font-semibold text-[var(--op-text)]">
                      {property.views.map((v) => pick(v, locale)).join(', ')}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-[var(--op-border)] p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--op-text)]">
                  <Building2 className="h-4 w-4 text-[var(--op-primary)]" />
                  {t.property.roomsSpecs}
                </h3>
                <dl className="mt-3 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--op-muted)]">{t.property.yearBuilt}</dt>
                    <dd className="tabular-nums font-semibold text-[var(--op-text)]">
                      {property.yearBuilt || '—'}
                    </dd>
                  </div>
                  {property.buildingCondition && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--op-muted)]">{t.property.condition}</dt>
                      <dd className="font-semibold text-[var(--op-text)]">
                        {t.enums[property.buildingCondition]}
                      </dd>
                    </div>
                  )}
                  {property.serviceCharge && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--op-muted)]">{t.property.serviceCharge}</dt>
                      <dd className="tabular-nums font-semibold text-[var(--op-text)]">
                        {formatOMR(property.serviceCharge, locale)}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </div>

          {/* Documents, Floor Plans & Gated Dossiers */}
          {docs.length > 0 && (
            <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--op-primary)]">
                    — {locale === 'ar' ? 'المستندات والمخططات' : 'DOSSIERS & FLOOR PLANS'}
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[var(--op-text)]">
                    {locale === 'ar' ? 'الكتيبات وسندات الملكية' : 'Verified Property Documents'}
                  </h2>
                </div>
                {!activeUser && (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--op-primary)] hover:underline"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {locale === 'ar' ? 'سجّل الدخول لعرض سندات الملكية' : 'Sign in for title deeds'}
                  </Link>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {docs.map((doc) => {
                  const fileHref = mediaUrl(doc.filename)
                  const isPdf = doc.mimeType === 'application/pdf' || doc.filename.toLowerCase().endsWith('.pdf')
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--op-primary)]">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          <span className="uppercase">{doc.docType.replace('_', ' ')}</span>
                          <span className="text-[10px] text-[var(--op-muted)]">· {doc.accessLevel}</span>
                        </div>
                        <div className="mt-1 truncate text-sm font-bold text-[var(--op-text)]">
                          {pick(doc.title, locale)}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {isPdf && (
                          <button
                            type="button"
                            onClick={() => setActivePdfUrl(activePdfUrl === fileHref ? null : fileHref)}
                            className="rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--op-text)]"
                          >
                            {activePdfUrl === fileHref
                              ? locale === 'ar'
                                ? 'إخفاء'
                                : 'Close'
                              : locale === 'ar'
                                ? 'معاينة'
                                : 'Preview'}
                          </button>
                        )}
                        <a
                          href={fileHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--op-primary)] px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {locale === 'ar' ? 'فتح' : 'Open'}
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>

              {activePdfUrl && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[var(--op-border)]">
                  <iframe
                    src={activePdfUrl}
                    title="Property PDF Floor Plan"
                    className="h-[440px] w-full bg-white"
                  />
                </div>
              )}
            </div>
          )}

          {/* Amenities & Lifestyle Highlights */}
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--op-primary)]">
              — {t.property.amenitiesKicker}
            </div>
            <h2 className="mt-1 text-xl font-bold text-[var(--op-text)]">{t.property.amenitiesTitle}</h2>

            {property.features.length > 0 && (
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--op-muted)]">
                  {t.property.propertyFeatures}
                </div>
                <div className="mt-3 space-y-4">
                  {property.features.map((group) => (
                    <div key={group.category.en}>
                      <div className="mb-2 text-xs font-medium text-[var(--op-muted)]">
                        {pick(group.category, locale)}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <span
                            key={item.en}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#146356]/20 bg-[#146356]/5 px-3 py-1.5 text-xs font-semibold text-[var(--op-primary)]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {pick(item, locale)}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--op-muted)]">
                {t.property.communityFacilities}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {property.amenities.map((item) => (
                  <span
                    key={item.en}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--op-border)] bg-[var(--op-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--op-text)]"
                  >
                    <Check className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                    {pick(item, locale)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* OpenStreetMap Location Map */}
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[var(--op-text)]">{t.property.locationMap}</h2>
                <p className="text-xs text-[var(--op-muted)]">
                  {pick(property.locationName, locale)} ·{' '}
                  {property.locationPrecision && property.locationPrecision !== 'exact'
                    ? locale === 'ar'
                      ? 'إحداثيات تقريبية حسب إعدادات الخصوصية'
                      : 'Approximate neighbourhood location shown per owner privacy setting'
                    : locale === 'ar'
                      ? 'الموقع الموثق على خريطة OpenStreetMap'
                      : 'Verified coordinates on OpenStreetMap'}
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--op-muted)]">
                {property.latitude.toFixed(4)}, {property.longitude.toFixed(4)}
              </span>
            </div>
            <OsmPropertyMap
              properties={[property]}
              locale={locale}
              selectedId={property.id}
              heightClass="h-[320px]"
            />
          </div>

          {/* Project & Developer link */}
          {(project || developer) && (
            <div className="grid gap-4 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:grid-cols-2">
              {project && (
                <div>
                  <div className="text-xs font-semibold uppercase text-[var(--op-muted)]">
                    {t.nav.projects}
                  </div>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="mt-1 block text-base font-bold text-[var(--op-primary)] hover:underline"
                  >
                    {pick(project.name, locale)}
                  </Link>
                  <p className="mt-1 text-xs text-[var(--op-muted)]">
                    {pick(project.shortDescription, locale)}
                  </p>
                </div>
              )}
              {developer && (
                <div>
                  <div className="text-xs font-semibold uppercase text-[var(--op-muted)]">
                    {t.nav.developers}
                  </div>
                  <Link
                    href={`/developers/${developer.slug}`}
                    className="mt-1 block text-base font-bold text-[var(--op-primary)] hover:underline"
                  >
                    {pick(developer.name, locale)}
                  </Link>
                  <p className="mt-1 font-mono text-xs text-[var(--op-muted)]">{developer.licenseNumber}</p>
                </div>
              )}
            </div>
          )}

          {/* Client Reviews */}
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[var(--op-text)]">{t.property.reviewsTitle}</h2>
                <p className="mt-1 text-xs text-[var(--op-muted)]">
                  {property.ratingSummary.average > 0
                    ? `${property.ratingSummary.average.toFixed(1)} / 5.0 · ${reviews.length} reviews`
                    : t.property.noReviews}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewForm((v) => !v)}
                className="rounded-xl border border-[var(--op-primary)] px-4 py-2 text-xs font-semibold text-[var(--op-primary)] transition hover:bg-[#146356] hover:text-white"
              >
                {t.property.writeReview}
              </button>
            </div>

            {showReviewForm && (
              <form
                onSubmit={handleReviewSubmit}
                className="mt-4 space-y-3 rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-4"
              >
                {!activeUser && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800">
                    <Link href="/login" className="font-semibold underline">
                      {locale === 'ar' ? 'سجّل الدخول' : 'Sign in'}
                    </Link>{' '}
                    {locale === 'ar'
                      ? 'لإرسال تقييم موثق بعد المعاينة.'
                      : 'to submit a verified review after completing a viewing.'}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--op-text)]">Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="text-amber-500"
                    >
                      <Star className={`h-4 w-4 ${star <= reviewRating ? 'fill-amber-400' : ''}`} />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder={locale === 'ar' ? 'عنوان التقييم' : 'Review headline'}
                  className="h-10 w-full rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={locale === 'ar' ? 'شارك تجربتك مع هذا العقار...' : 'Share your verified experience...'}
                  className="w-full rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#146356] px-4 py-2 text-xs font-semibold text-white"
                >
                  {locale === 'ar' ? 'إرسال التقييم' : 'Submit Review'}
                </button>
              </form>
            )}

            <div className="mt-5 space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-[var(--op-border)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-[var(--op-text)]">{rev.title}</div>
                    <div className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {rev.overall}.0
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-[var(--op-muted)]">{rev.comment}</p>
                  {rev.agentResponse && (
                    <div className="mt-3 rounded-lg bg-[var(--op-bg)] p-3 text-xs text-[var(--op-text)]">
                      <span className="font-semibold text-[var(--op-primary)]">Advisor response: </span>
                      {rev.agentResponse}
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--op-muted)]">
                    <span>
                      {rev.customerName} · {formatDate(rev.createdAt, locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleHelpful(rev.id)}
                      className="inline-flex items-center gap-1 hover:text-[var(--op-primary)]"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>Helpful ({rev.helpfulCount})</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Booking & Enquiry Card */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--op-muted)]">
                {property.purpose === 'rent' ? t.property.rentalRate : t.property.askingPrice}
              </div>
              <div className="mt-1 tabular-nums text-2xl font-extrabold text-[var(--op-primary)] sm:text-3xl">
                {formatOMR(property.price, locale, property.pricePeriod)}
              </div>

              <div className="mt-5 grid grid-cols-2 rounded-xl bg-[var(--op-bg)] p-1">
                <button
                  type="button"
                  onClick={() => setSidebarTab('viewing')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                    sidebarTab === 'viewing'
                      ? 'bg-[var(--op-surface)] text-[var(--op-primary)] shadow-sm'
                      : 'text-[var(--op-muted)]'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  {t.property.viewingTab}
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('enquiry')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                    sidebarTab === 'enquiry'
                      ? 'bg-[var(--op-surface)] text-[var(--op-primary)] shadow-sm'
                      : 'text-[var(--op-muted)]'
                  }`}
                >
                  <Mail className="h-4 w-4" />
                  {t.property.enquiryTab}
                </button>
              </div>

              {sidebarTab === 'viewing' ? (
                <form onSubmit={handleViewingSubmit} className="mt-5 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--op-text)]">{t.property.requestViewingTitle}</h3>
                    <p className="mt-1 text-xs text-[var(--op-muted)]">{t.property.requestViewingSub}</p>
                  </div>

                  {!activeUser && (
                    <div className="rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-3 text-xs text-[var(--op-muted)]">
                      {locale === 'ar'
                        ? 'يتطلب حجز المعاينة الخاصة تسجيل الدخول.'
                        : 'Private viewing appointments require an authenticated account.'}{' '}
                      <Link href="/login" className="font-semibold text-[var(--op-primary)] underline">
                        {t.nav.login}
                      </Link>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                      {t.property.dateLabel} *
                    </label>
                    <input
                      type="date"
                      required
                      value={viewingDate}
                      onChange={(e) => setViewingDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                      {t.property.timeLabel} *
                    </label>
                    <input
                      type="time"
                      required
                      value={viewingTime}
                      onChange={(e) => setViewingTime(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                      {t.property.notesLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={viewingNotes}
                      onChange={(e) => setViewingNotes(e.target.value)}
                      placeholder={t.property.notesPlaceholder}
                      className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm text-[var(--op-text)]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={viewingSubmitting}
                    className="w-full rounded-xl bg-[#146356] py-3 text-sm font-semibold text-white transition hover:bg-[#0f4d42] disabled:opacity-60"
                  >
                    {t.property.requestViewingBtn}
                  </button>

                  {viewingRef && (
                    <div className="rounded-xl border border-[#146356]/30 bg-[#146356]/10 p-3 text-xs font-semibold text-[var(--op-primary)]">
                      {t.property.viewingSuccess.replace('{ref}', viewingRef)}
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="mt-5 space-y-3.5">
                  <div>
                    <h3 className="text-base font-bold text-[var(--op-text)]">{t.property.enquiryTitle}</h3>
                    <p className="mt-1 text-xs text-[var(--op-muted)]">{t.property.enquirySub}</p>
                  </div>

                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={t.property.fullName}
                    className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                  />
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder={t.property.email}
                    className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                  />
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder={t.property.phone}
                    className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                  />
                  <select
                    value={preferredContact}
                    onChange={(e) => setPreferredContact(e.target.value as 'whatsapp' | 'phone' | 'email')}
                    className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="phone">Phone</option>
                    <option value="email">Email</option>
                  </select>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.property.notesPlaceholder}
                    className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm text-[var(--op-text)]"
                  />
                  <label className="flex items-start gap-2 text-xs text-[var(--op-muted)]">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => setConsentAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-[var(--op-border)]"
                    />
                    <span>{t.property.consentLabel}</span>
                  </label>
                  <button
                    type="submit"
                    disabled={enquirySubmitting}
                    className="w-full rounded-xl bg-[#146356] py-3 text-sm font-semibold text-white transition hover:bg-[#0f4d42]"
                  >
                    {t.property.sendEnquiryBtn}
                  </button>

                  {enquiryRef && (
                    <div className="rounded-xl border border-[#146356]/30 bg-[#146356]/10 p-3 text-xs font-semibold text-[var(--op-primary)]">
                      {t.property.enquirySuccess.replace('{ref}', enquiryRef)}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Assigned Advisor Card */}
            {agent && (
              <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--op-muted)]">
                  {t.property.assignedAdvisor}
                </div>
                <div className="mt-3 flex items-center gap-3.5">
                  <div className="relative h-14 w-14 overflow-hidden rounded-full border border-[var(--op-border)]">
                    <Image
                      src={mediaUrl(agent.photo)}
                      alt={pick(agent.name, locale)}
                      fill
                      sizes="56px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--op-text)]">{pick(agent.name, locale)}</div>
                    <div className="text-xs text-[var(--op-muted)]">{pick(agent.title, locale)}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--op-primary)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {t.property.licence}: {agent.licenseNumber}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 text-xs text-[var(--op-muted)]">
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                    <span dir="ltr">{agent.phone}</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                    {agent.email}
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Similar Properties */}
      {similarProperties.length > 0 && (
        <section className="mt-14 border-t border-[var(--op-border)] pt-10">
          <h2 className="mb-6 text-2xl font-bold text-[var(--op-text)]">{t.property.similarTitle}</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {similarProperties.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
