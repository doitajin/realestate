'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Heart,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { formatCompactOMR, formatDate, mediaUrl, pick } from '@/lib/format'
import type {
  AgentApplication,
  AuditLogEntry,
  DocumentAccessLevel,
  Enquiry,
  FollowUp,
  LeadStatus,
  LocationItem,
  LocationPrecision,
  NotificationItem,
  Property,
  PropertyDocument,
  PropertyPurpose,
  PropertyStatus,
  PropertyTypeSlug,
  ReviewItem,
  SavedSearch,
  UserAccount,
  ViewingRequest,
  ViewingStatus,
} from '@/lib/types'
import { usePortal } from './PortalProvider'
import { PropertyCard } from './PropertyCard'

interface DashboardData {
  user: UserAccount
  locations: LocationItem[]
  properties: Property[]
  enquiries: Enquiry[]
  viewings: ViewingRequest[]
  followUps: FollowUp[]
  reviews: ReviewItem[]
  notifications: NotificationItem[]
  savedSearches: SavedSearch[]
  favorites: number[]
  auditLogs: AuditLogEntry[]
  users: UserAccount[]
  agentApplications: AgentApplication[]
}

export function DashboardShell({
  workspace,
}: {
  workspace: 'customer' | 'agent' | 'admin'
}) {
  const router = useRouter()
  const { locale, activeUser, mfaVerified, authLoaded, refreshAuth, logout, showToast, t } = usePortal()

  const [data, setData] = useState<DashboardData | null>(null)
  const [mfaGateRequired, setMfaGateRequired] = useState(false)
  const [mfaGateCode, setMfaGateCode] = useState('')
  const [tab, setTab] = useState<string>('overview')
  const [reviewFilter, setReviewFilter] = useState<ReviewItem['status']>('pending')

  // Lead note & follow-up state
  const [newFollowUpTitle, setNewFollowUpTitle] = useState('')
  const [newFollowUpLeadId, setNewFollowUpLeadId] = useState<number>(501)
  const [noteInputs, setNoteInputs] = useState<Record<number, string>>({})

  // Viewing reschedule state
  const [rescheduleId, setRescheduleId] = useState<number | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('2026-12-20')
  const [rescheduleTime, setRescheduleTime] = useState('10:00')

  // Admin TOTP enrollment state
  const [mfaSecretInfo, setMfaSecretInfo] = useState<{ secret: string; otpauthUri: string } | null>(null)
  const [mfaSetupCode, setMfaSetupCode] = useState('')

  // Customer PDPL erasure modal state
  const [showEraseConfirm, setShowEraseConfirm] = useState(false)
  const [eraseText, setEraseText] = useState('')
  const [erasing, setErasing] = useState(false)

  // Agent / Admin Listing Creator & Editor state
  const [showListingForm, setShowListingForm] = useState(false)
  const [editingPropertyId, setEditingPropertyId] = useState<number | null>(null)
  const [titleEn, setTitleEn] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [shortDescEn, setShortDescEn] = useState('')
  const [shortDescAr, setShortDescAr] = useState('')
  const [descEn, setDescEn] = useState('')
  const [descAr, setDescAr] = useState('')
  const [purpose, setPurpose] = useState<PropertyPurpose>('sale')
  const [propertyType, setPropertyType] = useState<PropertyTypeSlug>('villa')
  const [price, setPrice] = useState('250000')
  const [pricePeriod, setPricePeriod] = useState<'total' | 'monthly' | 'yearly'>('total')
  const [locationId, setLocationId] = useState<number>(42)
  const [areaSqm, setAreaSqm] = useState('340')
  const [bedrooms, setBedrooms] = useState('4')
  const [bathrooms, setBathrooms] = useState('4')
  const [furnishing, setFurnishing] = useState<Property['furnishing']>('unfurnished')
  const [locationPrecision, setLocationPrecision] = useState<LocationPrecision>('exact')
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [uploadedDocs, setUploadedDocs] = useState<PropertyDocument[]>([])
  const [docUploadType, setDocUploadType] = useState<PropertyDocument['docType']>('floor_plan')
  const [docAccessLevel, setDocAccessLevel] = useState<DocumentAccessLevel>('customer')
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [savingListing, setSavingListing] = useState(false)

  const refresh = useCallback(async () => {
    if (!activeUser) return
    const res = await fetch('/api/dashboard', { cache: 'no-store' })
    if (res.status === 403) {
      const err = (await res.json()) as { mfaRequired?: boolean }
      if (err.mfaRequired) {
        setMfaGateRequired(true)
        return
      }
    }
    if (res.ok) {
      setMfaGateRequired(false)
      const json = (await res.json()) as DashboardData
      setData(json)
    }
  }, [activeUser])

  useEffect(() => {
    if (!authLoaded || !activeUser) return
    queueMicrotask(() => {
      void refresh()
    })
  }, [authLoaded, activeUser, refresh])

  const resetListingForm = () => {
    setEditingPropertyId(null)
    setTitleEn('')
    setTitleAr('')
    setShortDescEn('')
    setShortDescAr('')
    setDescEn('')
    setDescAr('')
    setPurpose('sale')
    setPropertyType('villa')
    setPrice('250000')
    setPricePeriod('total')
    setLocationId(42)
    setAreaSqm('340')
    setBedrooms('4')
    setBathrooms('4')
    setFurnishing('unfurnished')
    setLocationPrecision('exact')
    setUploadedImages([])
    setUploadedDocs([])
  }

  const startEditListing = (prop: Property) => {
    setEditingPropertyId(prop.id)
    setTitleEn(prop.title.en)
    setTitleAr(prop.title.ar)
    setShortDescEn(prop.shortDescription.en)
    setShortDescAr(prop.shortDescription.ar)
    setDescEn(prop.description.en)
    setDescAr(prop.description.ar)
    setPurpose(prop.purpose)
    setPropertyType(prop.propertyType)
    setPrice(String(prop.price))
    setPricePeriod(prop.pricePeriod)
    setLocationId(prop.locationId)
    setAreaSqm(String(prop.areaSqm))
    setBedrooms(prop.bedrooms !== null ? String(prop.bedrooms) : '0')
    setBathrooms(prop.bathrooms !== null ? String(prop.bathrooms) : '0')
    setFurnishing(prop.furnishing)
    setLocationPrecision(prop.locationPrecision || 'exact')
    setUploadedImages(prop.images)
    setUploadedDocs(prop.documents || [])
    setShowListingForm(true)
  }

  const handleUploadFile = async (file: File, kind: 'image' | 'document') => {
    setUploadingMedia(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/media/upload', { method: 'POST', body: fd })
      const payload = (await res.json()) as {
        filename?: string
        mimeType?: string
        error?: string
      }
      if (!res.ok || !payload.filename) {
        showToast(payload.error || 'Upload failed', 'error')
        return
      }
      if (kind === 'image') {
        setUploadedImages((prev) => [...prev, payload.filename!])
        showToast('Photo uploaded')
      } else {
        const doc: PropertyDocument = {
          id: `doc-${Date.now()}`,
          title: { en: file.name, ar: file.name },
          filename: payload.filename,
          mimeType: payload.mimeType || 'application/pdf',
          accessLevel: docAccessLevel,
          docType: docUploadType,
        }
        setUploadedDocs((prev) => [...prev, doc])
        showToast('Document attached')
      }
    } finally {
      setUploadingMedia(false)
    }
  }

  const handleSaveListing = async (mode: 'draft' | 'review' | 'publish') => {
    setSavingListing(true)
    try {
      if (editingPropertyId) {
        const targetStatus: PropertyStatus =
          mode === 'publish' ? 'published' : mode === 'review' ? 'pending_review' : 'draft'
        const res = await fetch('/api/properties', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingPropertyId,
            titleEn,
            titleAr: titleAr || titleEn,
            shortDescriptionEn: shortDescEn,
            descriptionEn: descEn,
            price: Number(price),
            images: uploadedImages,
            status: targetStatus,
          }),
        })
        const payload = (await res.json()) as { error?: string }
        if (!res.ok) {
          showToast(payload.error || 'Could not update listing', 'error')
          return
        }
        showToast(`Listing updated (${targetStatus})`)
      } else {
        const res = await fetch('/api/properties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            titleEn,
            titleAr: titleAr || titleEn,
            shortDescriptionEn: shortDescEn,
            shortDescriptionAr: shortDescAr || shortDescEn,
            descriptionEn: descEn,
            descriptionAr: descAr || descEn,
            purpose,
            propertyType,
            price: Number(price),
            pricePeriod,
            locationId,
            areaSqm: Number(areaSqm),
            bedrooms: bedrooms ? Number(bedrooms) : null,
            bathrooms: bathrooms ? Number(bathrooms) : null,
            furnishing,
            locationPrecision,
            images: uploadedImages,
            documents: uploadedDocs,
            submitForReview: mode === 'review',
            publishImmediately: mode === 'publish',
          }),
        })
        const payload = (await res.json()) as { error?: string }
        if (!res.ok) {
          showToast(payload.error || 'Could not create listing', 'error')
          return
        }
        showToast(
          mode === 'publish'
            ? 'Listing published & saved-search alerts triggered'
            : mode === 'review'
              ? 'Listing submitted for admin review'
              : 'Listing saved as draft',
        )
      }
      resetListingForm()
      setShowListingForm(false)
      void refresh()
    } finally {
      setSavingListing(false)
    }
  }

  const handleViewingAction = async (
    id: number,
    status: ViewingStatus,
    nextDate?: string,
    nextTime?: string,
  ) => {
    const res = await fetch('/api/viewings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        status,
        requestedDate: nextDate,
        requestedTime: nextTime,
      }),
    })
    if (res.ok) {
      setRescheduleId(null)
      showToast(`Viewing updated to ${status}`)
      void refresh()
    } else {
      const err = (await res.json()) as { error?: string }
      showToast(err.error || 'Unable to update viewing', 'error')
    }
  }

  const handleLeadUpdate = async (id: number, status?: LeadStatus, internalNote?: string) => {
    const res = await fetch('/api/enquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, internalNote }),
    })
    if (res.ok) {
      if (internalNote) {
        setNoteInputs((prev) => ({ ...prev, [id]: '' }))
      }
      showToast(status ? `Lead status updated to ${status}` : 'Internal note added')
      void refresh()
    } else {
      const err = (await res.json()) as { error?: string }
      showToast(err.error || 'Update rejected', 'error')
    }
  }

  const handlePropertyStatus = async (id: number, status: PropertyStatus, rejectionReason?: string) => {
    const res = await fetch('/api/properties', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, rejectionReason }),
    })
    if (res.ok) {
      showToast(
        status === 'published'
          ? 'Listing published & matching alerts notified'
          : `Listing updated to ${status}`,
      )
      void refresh()
    } else {
      const err = (await res.json()) as { error?: string }
      showToast(err.error || 'Could not update listing', 'error')
    }
  }

  const handleApplicationDecision = async (id: number, decision: 'approved' | 'rejected') => {
    const res = await fetch('/api/agent-applications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, decision }),
    })
    if (res.ok) {
      showToast(`Advisor application ${decision}`)
      void refresh()
    }
  }

  const handleReviewModeration = async (id: number, status: ReviewItem['status']) => {
    const res = await fetch('/api/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    if (res.ok) {
      showToast(`Review marked ${status}`)
      void refresh()
    }
  }

  const handleDeleteSavedSearch = async (id: number) => {
    const res = await fetch(`/api/saved-searches?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      showToast('Saved search removed')
      void refresh()
    }
  }

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFollowUpTitle.trim()) return
    const res = await fetch('/api/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'addFollowUp',
        leadId: newFollowUpLeadId,
        title: newFollowUpTitle.trim(),
      }),
    })
    if (res.ok) {
      setNewFollowUpTitle('')
      showToast('Follow-up added')
      void refresh()
    }
  }

  const handleToggleFollowUp = async (followUpId: number) => {
    const res = await fetch('/api/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggleFollowUp', followUpId }),
    })
    if (res.ok) void refresh()
  }

  const handleMarkAllRead = async () => {
    const res = await fetch('/api/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'markAllRead' }),
    })
    if (res.ok) {
      showToast('Notifications marked as read')
      void refresh()
    }
  }

  const handleVerifyMfaGate = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', code: mfaGateCode }),
    })
    if (res.ok) {
      setMfaGateCode('')
      await refreshAuth()
      await refresh()
      showToast('Admin console unlocked')
    } else {
      const err = (await res.json()) as { error?: string }
      showToast(err.error || 'Invalid authenticator code', 'error')
    }
  }

  const handleEnrollMfa = async () => {
    const res = await fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'enroll' }),
    })
    if (res.ok) {
      const info = (await res.json()) as { secret: string; otpauthUri: string }
      setMfaSecretInfo(info)
    }
  }

  const handleConfirmMfaSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', code: mfaSetupCode }),
    })
    if (res.ok) {
      setMfaSecretInfo(null)
      setMfaSetupCode('')
      await refreshAuth()
      await refresh()
      showToast('Two-Factor Authentication enabled')
    } else {
      const err = (await res.json()) as { error?: string }
      showToast(err.error || 'Invalid code', 'error')
    }
  }

  const handleDisableMfa = async () => {
    const res = await fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'disable' }),
    })
    if (res.ok) {
      await refreshAuth()
      await refresh()
      showToast('TOTP MFA disabled')
    }
  }

  const handleEraseAccount = async () => {
    if (eraseText.trim().toUpperCase() !== 'DELETE') return
    setErasing(true)
    try {
      const res = await fetch('/api/privacy/delete', { method: 'POST' })
      const payload = (await res.json()) as { reference?: string; error?: string }
      if (!res.ok) {
        showToast(payload.error || 'Unable to erase account', 'error')
        return
      }
      await logout()
      showToast(`Account anonymized · DSR Ref ${payload.reference}`, 'info')
      router.push('/')
    } finally {
      setErasing(false)
    }
  }

  // Loading auth state
  if (!authLoaded) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[var(--op-muted)]">
        Loading workspace...
      </div>
    )
  }

  // Unauthenticated gate
  if (!activeUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-[var(--op-primary)]" />
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--op-text)]">
            {locale === 'ar' ? 'تسجيل الدخول مطلوب' : 'Authentication Required'}
          </h1>
          <p className="mt-2 text-sm text-[var(--op-muted)]">
            {locale === 'ar'
              ? 'يرجى تسجيل الدخول للوصول إلى لوحة التحكم وإدارة المعاينات والعقارات.'
              : 'Sign in with your verified account to access your dashboard, enquiries, and property tools.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-[var(--op-primary)] px-6 py-2.5 text-sm font-semibold text-white"
            >
              {t.nav.login}
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-[var(--op-border)] px-6 py-2.5 text-sm font-semibold text-[var(--op-text)]"
            >
              {t.nav.signup}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Role authorization check
  const hasWorkspaceAccess =
    (workspace === 'customer' && activeUser.role === 'customer') ||
    (workspace === 'agent' && (activeUser.role === 'agent' || activeUser.role === 'super_admin')) ||
    (workspace === 'admin' && (activeUser.role === 'admin' || activeUser.role === 'super_admin'))

  if (!hasWorkspaceAccess) {
    const homeDash =
      activeUser.role === 'admin' || activeUser.role === 'super_admin'
        ? '/dashboard/admin'
        : activeUser.role === 'agent'
          ? '/dashboard/agent'
          : '/dashboard/customer'
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-xl font-bold text-[var(--op-text)]">
            {locale === 'ar' ? 'الصلاحية مقيدة لهذا القسم' : 'Restricted Workspace'}
          </h1>
          <p className="mt-2 text-sm text-[var(--op-muted)]">
            {locale === 'ar'
              ? 'حسابك الحالي لا يملك صلاحية الدخول إلى لوحة التحكم هذه.'
              : `Your account role (${activeUser.role.replace('_', ' ')}) is scoped to its designated workspace.`}
          </p>
          <Link
            href={homeDash}
            className="mt-6 inline-flex rounded-xl bg-[var(--op-primary)] px-6 py-2.5 text-sm font-semibold text-white"
          >
            {locale === 'ar' ? 'الانتقال إلى مساحتي' : 'Open My Workspace'}
          </Link>
        </div>
      </div>
    )
  }

  // Admin MFA challenge gate
  if (workspace === 'admin' && (mfaGateRequired || (activeUser.mfaEnabled && !mfaVerified))) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-8">
          <KeyRound className="h-8 w-8 text-[var(--op-primary)]" />
          <h1 className="mt-3 text-xl font-extrabold text-[var(--op-text)]">
            {locale === 'ar' ? 'التحقق الثنائي للإدارة مطلوب' : 'Admin MFA Verification Required'}
          </h1>
          <p className="mt-1.5 text-xs text-[var(--op-muted)]">
            Enter your 6-digit TOTP authenticator code to unlock administrative controls.
          </p>
          <form onSubmit={handleVerifyMfaGate} className="mt-5 space-y-3">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={mfaGateCode}
              onChange={(e) => setMfaGateCode(e.target.value)}
              placeholder="000000"
              className="h-12 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 font-mono text-lg tracking-widest"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[var(--op-primary)] py-2.5 text-sm font-semibold text-white"
            >
              Verify & Unlock
            </button>
          </form>
        </div>
      </div>
    )
  }

  const navItems =
    workspace === 'customer'
      ? [
          { id: 'overview', label: t.dashboards.overview, icon: LayoutDashboard },
          { id: 'viewings', label: t.dashboards.viewings, icon: Calendar },
          { id: 'enquiries', label: t.dashboards.enquiries, icon: MessageSquare },
          { id: 'searches', label: t.dashboards.savedSearches, icon: Search },
          { id: 'favorites', label: t.dashboards.favorites, icon: Heart },
          { id: 'notifications', label: t.dashboards.notifications, icon: Bell },
        ]
      : workspace === 'agent'
        ? [
            { id: 'overview', label: t.dashboards.overview, icon: LayoutDashboard },
            { id: 'leads', label: t.dashboards.enquiries, icon: ClipboardList },
            { id: 'viewings', label: t.dashboards.viewings, icon: Calendar },
            { id: 'followups', label: t.dashboards.followUps, icon: CheckCircle2 },
            { id: 'properties', label: t.dashboards.myProperties, icon: Building2 },
          ]
        : [
            { id: 'overview', label: t.dashboards.overview, icon: LayoutDashboard },
            { id: 'approvals', label: t.dashboards.approvals, icon: Building2 },
            { id: 'onboarding', label: t.dashboards.onboarding, icon: UserCheck },
            { id: 'reviews', label: t.dashboards.reviewModeration, icon: Star },
            { id: 'leads', label: t.dashboards.enquiries, icon: ClipboardList },
            { id: 'security', label: t.dashboards.securityMfa, icon: KeyRound },
            { id: 'audit', label: t.dashboards.auditLog, icon: ShieldCheck },
          ]

  const activeName = pick(activeUser.name, locale)
  const initialLetter = activeName.charAt(0).toUpperCase() || 'O'

  const renderListingEditor = (isAdminMode: boolean) => (
    <div className="mb-6 rounded-2xl border border-[var(--op-primary)]/30 bg-[var(--op-bg)] p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-[var(--op-text)]">
          {editingPropertyId
            ? locale === 'ar'
              ? 'تعديل بيانات العقار'
              : 'Edit Property Listing'
            : locale === 'ar'
              ? 'إضافة عقار جديد'
              : 'Create New Property Listing'}
        </h3>
        <button
          type="button"
          onClick={() => {
            resetListingForm()
            setShowListingForm(false)
          }}
          className="text-xs font-semibold text-[var(--op-muted)] hover:text-[var(--op-text)]"
        >
          Close
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          placeholder="English Title *"
          className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
        />
        <input
          type="text"
          dir="rtl"
          value={titleAr}
          onChange={(e) => setTitleAr(e.target.value)}
          placeholder="العنوان بالعربية"
          className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
        />
        <input
          type="text"
          value={shortDescEn}
          onChange={(e) => setShortDescEn(e.target.value)}
          placeholder="Short Summary (English) *"
          className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
        />
        <input
          type="text"
          dir="rtl"
          value={shortDescAr}
          onChange={(e) => setShortDescAr(e.target.value)}
          placeholder="ملخص قصير بالعربية"
          className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <textarea
          rows={2}
          value={descEn}
          onChange={(e) => setDescEn(e.target.value)}
          placeholder="Full Description (English) *"
          className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm"
        />
        <textarea
          rows={2}
          dir="rtl"
          value={descAr}
          onChange={(e) => setDescAr(e.target.value)}
          placeholder="الوصف التفصيلي بالعربية"
          className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm"
        />
      </div>

      {!editingPropertyId && (
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <select
            value={purpose}
            onChange={(e) => setPurpose(e.target.value as PropertyPurpose)}
            className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold"
          >
            <option value="sale">For Sale</option>
            <option value="rent">For Rent</option>
            <option value="lease">Lease</option>
          </select>
          <select
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value as PropertyTypeSlug)}
            className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold"
          >
            <option value="villa">Villa</option>
            <option value="apartment">Apartment</option>
            <option value="penthouse">Penthouse</option>
            <option value="townhouse">Townhouse</option>
            <option value="office">Office</option>
            <option value="plot">Plot</option>
          </select>
          <select
            value={locationId}
            onChange={(e) => setLocationId(Number(e.target.value))}
            className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold"
          >
            {(data?.locations || []).map((loc) => (
              <option key={loc.id} value={loc.id}>
                {pick(loc.name, locale)}
              </option>
            ))}
          </select>
          <select
            value={locationPrecision}
            onChange={(e) => setLocationPrecision(e.target.value as LocationPrecision)}
            className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold"
          >
            <option value="exact">Map: Exact Pin</option>
            <option value="approximate">Map: Approximate</option>
            <option value="hidden">Map: Governorate Only</option>
          </select>
        </div>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-5">
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Price (OMR)"
          className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs"
        />
        {!editingPropertyId && (
          <>
            <select
              value={pricePeriod}
              onChange={(e) => setPricePeriod(e.target.value as 'total' | 'monthly' | 'yearly')}
              className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs"
            >
              <option value="total">Total Price</option>
              <option value="monthly">Per Month</option>
              <option value="yearly">Per Year</option>
            </select>
            <input
              type="number"
              value={areaSqm}
              onChange={(e) => setAreaSqm(e.target.value)}
              placeholder="Area (sqm)"
              className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs"
            />
            <input
              type="number"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              placeholder="Beds"
              className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs"
            />
            <input
              type="number"
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              placeholder="Baths"
              className="h-10 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs"
            />
          </>
        )}
      </div>

      {/* Multipart Image & Document Uploads */}
      <div className="mt-4 grid gap-4 border-t border-[var(--op-border)] pt-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--op-text)]">
            <Upload className="h-3.5 w-3.5 text-[var(--op-primary)]" />
            Property Photos (WebP / PNG / JPEG)
          </label>
          <input
            type="file"
            accept=".webp,.png,.jpg,.jpeg,image/webp,image/png,image/jpeg"
            disabled={uploadingMedia}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleUploadFile(f, 'image')
              e.target.value = ''
            }}
            className="block w-full text-xs text-[var(--op-muted)]"
          />
          {uploadedImages.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {uploadedImages.map((img, i) => (
                <div
                  key={`${img}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2 py-1 text-[11px]"
                >
                  <a href={mediaUrl(img)} target="_blank" rel="noreferrer" className="max-w-[140px] truncate underline">
                    {img}
                  </a>
                  <button
                    type="button"
                    onClick={() => setUploadedImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-rose-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {!editingPropertyId && (
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--op-text)]">
              <FileText className="h-3.5 w-3.5 text-[var(--op-primary)]" />
              Floor Plans & Title Deeds (PDF / Image)
            </label>
            <div className="mb-2 flex gap-2">
              <select
                value={docUploadType}
                onChange={(e) => setDocUploadType(e.target.value as PropertyDocument['docType'])}
                className="h-8 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2 text-[11px]"
              >
                <option value="floor_plan">Floor Plan</option>
                <option value="brochure">Brochure</option>
                <option value="title_deed">Title Deed</option>
                <option value="permit">MOHUP Permit</option>
              </select>
              <select
                value={docAccessLevel}
                onChange={(e) => setDocAccessLevel(e.target.value as DocumentAccessLevel)}
                className="h-8 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2 text-[11px]"
              >
                <option value="public">Public</option>
                <option value="customer">Signed-in Customers</option>
                <option value="agent">Agents & Staff</option>
                <option value="admin">Admin Only</option>
              </select>
            </div>
            <input
              type="file"
              accept=".pdf,.webp,.png,.jpg,.jpeg,application/pdf,image/*"
              disabled={uploadingMedia}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void handleUploadFile(f, 'document')
                e.target.value = ''
              }}
              className="block w-full text-xs text-[var(--op-muted)]"
            />
            {uploadedDocs.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {uploadedDocs.map((d) => (
                  <span
                    key={d.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2 py-1 text-[11px]"
                  >
                    {d.docType} ({d.accessLevel})
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={savingListing}
          onClick={() => void handleSaveListing('draft')}
          className="rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-4 py-2 text-xs font-semibold text-[var(--op-text)]"
        >
          Save Draft
        </button>
        <button
          type="button"
          disabled={savingListing}
          onClick={() => void handleSaveListing('review')}
          className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Submit for Admin Review
        </button>
        {isAdminMode && (
          <button
            type="button"
            disabled={savingListing}
            onClick={() => void handleSaveListing('publish')}
            className="rounded-xl bg-[var(--op-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Publish Immediately
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Workspace Header Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--op-muted)]">
          <ShieldCheck className="h-4 w-4 text-[var(--op-primary)]" />
          <span>{t.dashboards.roleSwitcher}</span>
          <span className="text-[var(--op-text)]">· {activeUser.email}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/properties"
            className="rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold text-[var(--op-text)] hover:border-[var(--op-primary)]"
          >
            {t.nav.properties}
          </Link>
          <button
            type="button"
            onClick={() => void logout().then(() => router.push('/'))}
            className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            {t.nav.logout}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-4">
            <div className="flex items-center gap-3 border-b border-[var(--op-border)] pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#146356] text-sm font-bold text-white">
                {initialLetter}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[var(--op-text)]">{activeName}</div>
                <div className="text-xs capitalize text-[var(--op-muted)]">
                  {activeUser.role.replace('_', ' ')}
                </div>
              </div>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = tab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm font-medium transition ${
                      active
                        ? 'bg-[#146356]/10 font-semibold text-[var(--op-primary)]'
                        : 'text-[var(--op-muted)] hover:bg-[var(--op-bg)] hover:text-[var(--op-text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>

            {workspace === 'customer' && (
              <div className="mt-5 space-y-2 border-t border-[var(--op-border)] pt-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--op-muted)]">
                  {t.dashboards.dataRights}
                </div>
                <a
                  href="/api/dashboard?export=true"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--op-border)] px-3 py-2 text-xs font-semibold text-[var(--op-text)] hover:border-[var(--op-primary)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                  {t.dashboards.exportData}
                </a>
                <button
                  type="button"
                  onClick={() => setShowEraseConfirm((v) => !v)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.dashboards.eraseAccount}
                </button>
                {showEraseConfirm && (
                  <div className="space-y-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-[11px] text-rose-800">
                    <p>Type DELETE to permanently anonymize your profile under Oman PDPL RD 6/2022.</p>
                    <input
                      type="text"
                      value={eraseText}
                      onChange={(e) => setEraseText(e.target.value)}
                      placeholder="DELETE"
                      className="h-8 w-full rounded-lg border border-rose-300 bg-white px-2 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      disabled={erasing || eraseText.trim().toUpperCase() !== 'DELETE'}
                      onClick={() => void handleEraseAccount()}
                      className="w-full rounded-lg bg-rose-700 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {erasing ? 'Erasing...' : 'Confirm Erasure'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="space-y-6 lg:col-span-9">
          {!data ? (
            <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-10 text-center text-sm text-[var(--op-muted)]">
              Loading workspace...
            </div>
          ) : (
            <>
              {/* CUSTOMER WORKSPACE */}
              {workspace === 'customer' && (
                <>
                  {tab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                            {data.favorites.length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            {t.dashboards.favorites}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                            {data.viewings.length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            {t.dashboards.viewings}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                            {data.savedSearches.length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            {t.dashboards.savedSearches}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                        <h2 className="text-lg font-bold text-[var(--op-text)]">
                          {locale === 'ar' ? 'العقارات المقترحة حسب تفضيلاتك' : 'Preference-Matched Residences'}
                        </h2>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          {data.properties
                            .filter((p) => p.status === 'published' && p.purpose === 'sale')
                            .slice(0, 2)
                            .map((p) => (
                              <PropertyCard key={p.id} property={p} />
                            ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === 'viewings' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-xl font-bold text-[var(--op-text)]">{t.dashboards.viewings}</h2>
                      <div className="mt-4 space-y-3">
                        {data.viewings.map((v) => {
                          const prop = data.properties.find((p) => p.id === v.propertyId)
                          return (
                            <div
                              key={v.id}
                              className="rounded-xl border border-[var(--op-border)] p-4"
                            >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                  <div className="flex items-center gap-2 font-mono text-xs text-[var(--op-muted)]">
                                    <span>{v.reference}</span>
                                    <span className="rounded bg-[#146356]/10 px-2 py-0.5 font-sans font-semibold text-[var(--op-primary)]">
                                      {v.status}
                                    </span>
                                  </div>
                                  <div className="mt-1 font-bold text-[var(--op-text)]">
                                    {prop ? pick(prop.title, locale) : `Property #${v.propertyId}`}
                                  </div>
                                  <div className="mt-1 text-xs text-[var(--op-muted)]">
                                    {v.requestedDate} at {v.requestedTime}
                                  </div>
                                </div>
                                {v.status !== 'cancelled' && v.status !== 'completed' && (
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRescheduleId(rescheduleId === v.id ? null : v.id)
                                        setRescheduleDate(v.requestedDate)
                                        setRescheduleTime(v.requestedTime)
                                      }}
                                      className="rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold text-[var(--op-text)]"
                                    >
                                      Reschedule
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleViewingAction(v.id, 'cancelled')}
                                      className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}
                              </div>
                              {rescheduleId === v.id && (
                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--op-border)] pt-3">
                                  <input
                                    type="date"
                                    value={rescheduleDate}
                                    onChange={(e) => setRescheduleDate(e.target.value)}
                                    className="h-9 rounded-lg border border-[var(--op-border)] px-2 text-xs"
                                  />
                                  <input
                                    type="time"
                                    value={rescheduleTime}
                                    onChange={(e) => setRescheduleTime(e.target.value)}
                                    className="h-9 rounded-lg border border-[var(--op-border)] px-2 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleViewingAction(v.id, 'rescheduled', rescheduleDate, rescheduleTime)
                                    }
                                    className="h-9 rounded-lg bg-[var(--op-primary)] px-3 text-xs font-semibold text-white"
                                  >
                                    Confirm New Time
                                  </button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {tab === 'enquiries' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-xl font-bold text-[var(--op-text)]">{t.dashboards.enquiries}</h2>
                      <div className="mt-4 space-y-3">
                        {data.enquiries.map((e) => (
                          <div key={e.id} className="rounded-xl border border-[var(--op-border)] p-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-[var(--op-muted)]">{e.reference}</span>
                              <span className="rounded bg-[#146356]/10 px-2 py-0.5 font-semibold text-[var(--op-primary)]">
                                {e.status}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-[var(--op-text)]">{e.message}</p>
                            <div className="mt-2 text-xs text-[var(--op-muted)]">
                              {formatDate(e.createdAt, locale)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tab === 'searches' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-xl font-bold text-[var(--op-text)]">{t.dashboards.savedSearches}</h2>
                      <div className="mt-4 space-y-3">
                        {data.savedSearches.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--op-border)] p-4"
                          >
                            <div>
                              <div className="font-bold text-[var(--op-text)]">{s.name}</div>
                              <div className="mt-1 text-xs text-[var(--op-muted)]">
                                {s.purpose || 'any'} ·{' '}
                                {s.maxPrice ? `Max ${formatCompactOMR(s.maxPrice, locale)}` : 'Any budget'} · Alerts:{' '}
                                {s.alertsEnabled ? 'On' : 'Off'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSavedSearch(s.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tab === 'favorites' && (
                    <div className="grid gap-5 md:grid-cols-2">
                      {data.properties
                        .filter((p) => data.favorites.includes(p.id))
                        .map((p) => (
                          <PropertyCard key={p.id} property={p} />
                        ))}
                    </div>
                  )}

                  {tab === 'notifications' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-[var(--op-text)]">{t.dashboards.notifications}</h2>
                        <button
                          type="button"
                          onClick={() => void handleMarkAllRead()}
                          className="rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold text-[var(--op-primary)]"
                        >
                          {t.dashboards.markAllRead}
                        </button>
                      </div>
                      <div className="mt-4 space-y-3">
                        {data.notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-4 ${
                              n.read
                                ? 'border-[var(--op-border)] opacity-75'
                                : 'border-[var(--op-primary)]/40 bg-[#146356]/5'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-bold text-[var(--op-text)]">{pick(n.title, locale)}</div>
                              {n.link && (
                                <Link href={n.link} className="text-xs font-semibold text-[var(--op-primary)] underline">
                                  Open
                                </Link>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[var(--op-muted)]">{pick(n.message, locale)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* AGENT WORKSPACE */}
              {workspace === 'agent' && (
                <>
                  {tab === 'overview' && (
                    <div className="grid gap-4 sm:grid-cols-4">
                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                        <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                          {data.enquiries.length}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                          Active Leads
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                        <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                          {data.viewings.filter((v) => v.status !== 'cancelled').length}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                          Scheduled Viewings
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                        <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                          {data.followUps.filter((f) => f.status !== 'completed').length}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                          Open Follow-ups
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                        <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                          {data.properties.length}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                          Portal Listings
                        </div>
                      </div>
                    </div>
                  )}

                  {(tab === 'overview' || tab === 'leads') && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-lg font-bold text-[var(--op-text)]">Lead Pipeline</h2>
                      <div className="mt-4 space-y-3">
                        {data.enquiries.map((lead) => (
                          <div key={lead.id} className="rounded-xl border border-[var(--op-border)] p-4">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div>
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-mono text-[var(--op-muted)]">{lead.reference}</span>
                                  <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold uppercase text-amber-800">
                                    {lead.priority}
                                  </span>
                                </div>
                                <div className="mt-1 font-bold text-[var(--op-text)]">
                                  {lead.guestName} · <span dir="ltr">{lead.guestPhone}</span>
                                </div>
                                <p className="mt-1 text-xs text-[var(--op-muted)]">{lead.message}</p>
                              </div>
                              <select
                                value={lead.status}
                                onChange={(e) =>
                                  void handleLeadUpdate(lead.id, e.target.value as LeadStatus)
                                }
                                className="h-9 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2.5 text-xs font-semibold"
                              >
                                {(
                                  [
                                    'new',
                                    'contacted',
                                    'qualified',
                                    'viewing_scheduled',
                                    'negotiating',
                                    'converted',
                                    'lost',
                                  ] as const
                                ).map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {lead.internalNotes.length > 0 && (
                              <div className="mt-2 space-y-1 rounded-lg bg-[var(--op-bg)] p-2.5 text-xs text-[var(--op-muted)]">
                                {lead.internalNotes.map((note, idx) => (
                                  <div key={idx}>• {note}</div>
                                ))}
                              </div>
                            )}
                            <div className="mt-2.5 flex gap-2">
                              <input
                                type="text"
                                value={noteInputs[lead.id] || ''}
                                onChange={(e) =>
                                  setNoteInputs((prev) => ({ ...prev, [lead.id]: e.target.value }))
                                }
                                placeholder="Add private agent note..."
                                className="h-8 flex-1 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const txt = noteInputs[lead.id]?.trim()
                                  if (txt) void handleLeadUpdate(lead.id, undefined, txt)
                                }}
                                className="h-8 rounded-lg border border-[var(--op-border)] px-3 text-xs font-semibold text-[var(--op-primary)]"
                              >
                                Add Note
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(tab === 'overview' || tab === 'viewings') && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-lg font-bold text-[var(--op-text)]">Viewing Calendar</h2>
                      <div className="mt-4 space-y-3">
                        {data.viewings.map((v) => {
                          const prop = data.properties.find((p) => p.id === v.propertyId)
                          return (
                            <div
                              key={v.id}
                              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--op-border)] p-4 sm:flex-row sm:items-center"
                            >
                              <div>
                                <div className="font-mono text-xs text-[var(--op-muted)]">
                                  {v.reference} · {v.requestedDate} {v.requestedTime}
                                </div>
                                <div className="mt-1 font-bold text-[var(--op-text)]">
                                  {v.customerName} — {prop ? pick(prop.shortTitle, locale) : ''}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <span className="rounded-lg bg-[var(--op-bg)] px-2.5 py-1 text-xs font-semibold">
                                  {v.status}
                                </span>
                                {v.status === 'requested' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleViewingAction(v.id, 'confirmed')}
                                    className="rounded-lg bg-[#146356] px-3 py-1 text-xs font-semibold text-white"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {v.status === 'confirmed' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleViewingAction(v.id, 'completed')}
                                    className="rounded-lg bg-[#146356] px-3 py-1 text-xs font-semibold text-white"
                                  >
                                    Complete
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {tab === 'followups' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-lg font-bold text-[var(--op-text)]">{t.dashboards.followUps}</h2>
                      <form onSubmit={handleAddFollowUp} className="mt-4 flex flex-wrap gap-2">
                        <select
                          value={newFollowUpLeadId}
                          onChange={(e) => setNewFollowUpLeadId(Number(e.target.value))}
                          className="h-10 rounded-xl border border-[var(--op-border)] px-3 text-xs"
                        >
                          {data.enquiries.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.reference} ({l.guestName})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={newFollowUpTitle}
                          onChange={(e) => setNewFollowUpTitle(e.target.value)}
                          placeholder="Follow-up task..."
                          className="h-10 flex-1 rounded-xl border border-[var(--op-border)] px-3 text-sm"
                        />
                        <button
                          type="submit"
                          className="h-10 rounded-xl bg-[#146356] px-4 text-xs font-semibold text-white"
                        >
                          Add Task
                        </button>
                      </form>
                      <div className="mt-4 space-y-2.5">
                        {data.followUps.map((f) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--op-border)] p-3.5"
                          >
                            <div>
                              <div
                                className={`text-sm font-semibold ${
                                  f.status === 'completed'
                                    ? 'line-through text-[var(--op-muted)]'
                                    : 'text-[var(--op-text)]'
                                }`}
                              >
                                {f.title}
                              </div>
                              <div className="text-xs text-[var(--op-muted)]">
                                Due {f.dueDate} · {f.type}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleToggleFollowUp(f.id)}
                              className="rounded-lg border border-[var(--op-border)] px-3 py-1 text-xs font-semibold"
                            >
                              {f.status === 'completed' ? 'Reopen' : 'Mark Done'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tab === 'properties' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-bold text-[var(--op-text)]">
                          {t.dashboards.myProperties}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            resetListingForm()
                            setShowListingForm((v) => !v)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--op-primary)] px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Plus className="h-4 w-4" />
                          New Listing
                        </button>
                      </div>

                      {showListingForm && renderListingEditor(false)}

                      <div className="space-y-3">
                        {data.properties.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--op-border)] p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono text-[var(--op-muted)]">{p.reference}</span>
                                <span className="rounded bg-[var(--op-bg)] px-2 py-0.5 font-semibold uppercase">
                                  {p.status}
                                </span>
                              </div>
                              <Link
                                href={`/properties/${p.slug}`}
                                className="mt-1 block font-bold text-[var(--op-text)] hover:text-[var(--op-primary)]"
                              >
                                {pick(p.title, locale)}
                              </Link>
                              <div className="text-xs text-[var(--op-muted)]">
                                {pick(p.locationName, locale)} · {formatCompactOMR(p.price, locale)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => startEditListing(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ADMIN WORKSPACE */}
              {workspace === 'admin' && (
                <>
                  {tab === 'overview' && (
                    <div className="space-y-6">
                      <div>
                        <h1 className="text-2xl font-extrabold text-[var(--op-text)]">
                          Admin Control Center
                        </h1>
                        <p className="mt-1 text-sm text-[var(--op-muted)]">
                          Monitor inventory approvals, agent onboarding, client reviews, and PDPL audit logs.
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-4">
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-[var(--op-primary)]">
                            {data.properties.filter((p) => p.status === 'published').length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            Published Listings
                          </div>
                        </div>
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-amber-600">
                            {data.properties.filter((p) => p.status === 'pending_review').length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            Pending Approvals
                          </div>
                        </div>
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-blue-600">
                            {data.agentApplications.filter((a) => a.status === 'pending').length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            Agent Applications
                          </div>
                        </div>
                        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5">
                          <div className="tabular-nums text-2xl font-extrabold text-[var(--op-text)]">
                            {data.users.length}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase text-[var(--op-muted)]">
                            Active Accounts
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {(tab === 'overview' || tab === 'approvals') && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-bold text-[var(--op-text)]">
                          {t.dashboards.approvals}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            resetListingForm()
                            setShowListingForm((v) => !v)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--op-primary)] px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          <Plus className="h-4 w-4" />
                          Create Listing
                        </button>
                      </div>

                      {showListingForm && renderListingEditor(true)}

                      <div className="mt-4 space-y-3">
                        {data.properties.map((prop) => (
                          <div
                            key={prop.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--op-border)] p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono text-[var(--op-muted)]">{prop.reference}</span>
                                <span
                                  className={`rounded px-2 py-0.5 font-semibold uppercase ${
                                    prop.status === 'published'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : prop.status === 'pending_review'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-rose-50 text-rose-700'
                                  }`}
                                >
                                  {prop.status}
                                </span>
                              </div>
                              <div className="mt-1 font-bold text-[var(--op-text)]">
                                {pick(prop.title, locale)}
                              </div>
                              <div className="mt-1 text-xs text-[var(--op-muted)]">
                                {pick(prop.locationName, locale)} · {formatCompactOMR(prop.price, locale)}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setTab('approvals')
                                  startEditListing(prop)
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--op-border)] px-3 py-1.5 text-xs font-semibold"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              {prop.status !== 'published' && (
                                <button
                                  type="button"
                                  onClick={() => void handlePropertyStatus(prop.id, 'published')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#146356] px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Publish
                                </button>
                              )}
                              {prop.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handlePropertyStatus(prop.id, 'rejected', 'Needs verification update')
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(tab === 'overview' || tab === 'onboarding') && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-lg font-bold text-[var(--op-text)]">
                        {t.dashboards.onboarding}
                      </h2>
                      <p className="mt-1 text-xs text-[var(--op-muted)]">
                        Verify MOHUP licences under Royal Decree 79/2025 before activating advisor accounts.
                      </p>
                      <div className="mt-4 space-y-3">
                        {data.agentApplications.length === 0 ? (
                          <div className="rounded-xl border border-[var(--op-border)] p-8 text-center text-xs text-[var(--op-muted)]">
                            No agent onboarding applications yet.
                          </div>
                        ) : (
                          data.agentApplications.map((app) => (
                            <div
                              key={app.id}
                              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--op-border)] p-4 sm:flex-row sm:items-center"
                            >
                              <div>
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-mono font-semibold text-[var(--op-primary)]">
                                    {app.licenseNumber}
                                  </span>
                                  <span className="rounded bg-[var(--op-bg)] px-2 py-0.5 font-semibold uppercase">
                                    {app.status}
                                  </span>
                                </div>
                                <div className="mt-1 font-bold text-[var(--op-text)]">
                                  {app.fullName} · {app.location} ({app.experienceYears} yrs)
                                </div>
                                <div className="text-xs text-[var(--op-muted)]">
                                  {app.email} · <span dir="ltr">{app.phone}</span>
                                </div>
                                <p className="mt-1 text-xs text-[var(--op-muted)]">{app.bio}</p>
                              </div>
                              {app.status === 'pending' && (
                                <div className="flex shrink-0 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handleApplicationDecision(app.id, 'approved')}
                                    className="rounded-lg bg-[var(--op-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                                  >
                                    Approve Advisor
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleApplicationDecision(app.id, 'rejected')}
                                    className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {(tab === 'overview' || tab === 'reviews') && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-xl font-bold text-[var(--op-text)]">
                        {t.dashboards.reviewModeration}
                      </h2>
                      <p className="mt-1 text-sm text-[var(--op-muted)]">
                        Approve, reject or flag customer reviews. Approved reviews roll up into the property&apos;s rating.
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {(
                          [
                            { key: 'pending', label: 'PENDING', color: 'text-amber-600' },
                            { key: 'approved', label: 'APPROVED', color: 'text-blue-600' },
                            { key: 'rejected', label: 'REJECTED', color: 'text-rose-600' },
                            { key: 'flagged', label: 'FLAGGED', color: 'text-rose-700' },
                          ] as const
                        ).map((card) => {
                          const count = data.reviews.filter((r) => r.status === card.key).length
                          return (
                            <div
                              key={card.key}
                              className="rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-4"
                            >
                              <div className={`tabular-nums text-2xl font-extrabold ${card.color}`}>
                                {count}
                              </div>
                              <div className="mt-1 text-[11px] font-semibold tracking-wider text-[var(--op-muted)]">
                                {card.label}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {(['pending', 'approved', 'rejected', 'flagged'] as const).map((statusKey) => {
                          const count = data.reviews.filter((r) => r.status === statusKey).length
                          return (
                            <button
                              key={statusKey}
                              type="button"
                              onClick={() => setReviewFilter(statusKey)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                                reviewFilter === statusKey
                                  ? 'bg-[#146356] text-white'
                                  : 'bg-[var(--op-bg)] text-[var(--op-muted)]'
                              }`}
                            >
                              {statusKey} ({count})
                            </button>
                          )
                        })}
                      </div>

                      <div className="mt-4 space-y-3">
                        {data.reviews.filter((r) => r.status === reviewFilter).length === 0 ? (
                          <div className="rounded-xl border border-[var(--op-border)] p-8 text-center text-sm text-[var(--op-muted)]">
                            No {reviewFilter} reviews.
                          </div>
                        ) : (
                          data.reviews
                            .filter((r) => r.status === reviewFilter)
                            .map((rev) => (
                              <div
                                key={rev.id}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--op-border)] p-4 sm:flex-row sm:items-center"
                              >
                                <div>
                                  <div className="font-bold text-[var(--op-text)]">
                                    {rev.title} · {rev.overall}/5
                                  </div>
                                  <p className="mt-1 text-xs text-[var(--op-muted)]">{rev.comment}</p>
                                  <div className="mt-1 text-[11px] text-[var(--op-muted)]">
                                    By {rev.customerName}
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewModeration(rev.id, 'approved')}
                                    className="rounded-lg bg-[#146356] px-3 py-1.5 text-xs font-semibold text-white"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewModeration(rev.id, 'rejected')}
                                    className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  )}

                  {tab === 'leads' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-lg font-bold text-[var(--op-text)]">All Portal Enquiries</h2>
                      <div className="mt-4 space-y-3">
                        {data.enquiries.map((e) => (
                          <div key={e.id} className="rounded-xl border border-[var(--op-border)] p-4">
                            <div className="flex justify-between text-xs">
                              <span className="font-mono text-[var(--op-muted)]">{e.reference}</span>
                              <span className="font-semibold text-[var(--op-primary)]">{e.status}</span>
                            </div>
                            <div className="mt-1 font-bold">{e.guestName}</div>
                            <p className="mt-1 text-xs text-[var(--op-muted)]">{e.message}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tab === 'security' && (
                    <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                      <h2 className="text-xl font-bold text-[var(--op-text)]">
                        {t.dashboards.securityMfa}
                      </h2>
                      <p className="mt-1 text-sm text-[var(--op-muted)]">
                        Protect staff operations with RFC 6238 TOTP Two-Factor Authentication.
                      </p>

                      <div className="mt-5 rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[var(--op-text)]">
                              TOTP Authenticator Status:{' '}
                              <span className={activeUser.mfaEnabled ? 'text-emerald-600' : 'text-amber-600'}>
                                {activeUser.mfaEnabled ? 'Enabled' : 'Not Configured'}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--op-muted)]">
                              Works with Google Authenticator, 1Password, or Apple Passwords.
                            </div>
                          </div>
                          {!activeUser.mfaEnabled ? (
                            <button
                              type="button"
                              onClick={() => void handleEnrollMfa()}
                              className="rounded-xl bg-[var(--op-primary)] px-4 py-2 text-xs font-semibold text-white"
                            >
                              Enable TOTP MFA
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleDisableMfa()}
                              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700"
                            >
                              Disable MFA
                            </button>
                          )}
                        </div>

                        {mfaSecretInfo && (
                          <form
                            onSubmit={handleConfirmMfaSetup}
                            className="mt-4 space-y-3 border-t border-[var(--op-border)] pt-4"
                          >
                            <div className="text-xs text-[var(--op-muted)]">
                              Add this Base32 secret to your authenticator app, then verify a 6-digit code:
                            </div>
                            <div className="rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] p-3 font-mono text-sm font-bold text-[var(--op-primary)]">
                              {mfaSecretInfo.secret}
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                required
                                value={mfaSetupCode}
                                onChange={(e) => setMfaSetupCode(e.target.value)}
                                placeholder="6-digit code"
                                className="h-10 w-44 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 font-mono text-sm"
                              />
                              <button
                                type="submit"
                                className="h-10 rounded-xl bg-[var(--op-primary)] px-4 text-xs font-semibold text-white"
                              >
                                Verify & Activate
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>
                  )}

                  {tab === 'audit' && (
                    <div className="space-y-6">
                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                        <h2 className="text-lg font-bold text-[var(--op-text)]">{t.dashboards.auditLog}</h2>
                        <div className="mt-4 space-y-2.5">
                          {data.auditLogs.map((log) => (
                            <div
                              key={log.id}
                              className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--op-border)] p-3.5 text-xs sm:flex-row sm:items-center"
                            >
                              <div>
                                <span className="font-mono font-semibold text-[var(--op-primary)]">
                                  {log.action}
                                </span>{' '}
                                · <span className="font-semibold text-[var(--op-text)]">{log.actorName}</span>
                                <div className="mt-0.5 text-[var(--op-muted)]">{log.summary}</div>
                              </div>
                              <span className="font-mono text-[11px] text-[var(--op-muted)]">
                                {formatDate(log.createdAt, locale)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--op-text)]">
                          <Users className="h-4 w-4 text-[var(--op-primary)]" />
                          {t.dashboards.users}
                        </h2>
                        <div className="mt-4 space-y-2">
                          {data.users.map((u) => (
                            <div
                              key={u.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--op-border)] px-4 py-2.5 text-xs"
                            >
                              <div>
                                <span className="font-bold text-[var(--op-text)]">{pick(u.name, locale)}</span>{' '}
                                <span className="text-[var(--op-muted)]">({u.email})</span>
                              </div>
                              <div className="flex items-center gap-2 font-mono">
                                <span className="uppercase text-[var(--op-primary)]">{u.role}</span>
                                <span className="text-[var(--op-muted)]">· {u.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
