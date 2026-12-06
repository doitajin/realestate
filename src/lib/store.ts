import {
  AGENTS,
  DEMO_USERS,
  DEVELOPERS,
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_ENQUIRIES,
  INITIAL_FOLLOW_UPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_SAVED_SEARCHES,
  INITIAL_VIEWINGS,
  LOCATIONS,
  PROJECTS,
  PROPERTIES,
} from './data'
import type {
  AgentApplication,
  AgentProfile,
  AuditLogEntry,
  ConsentLogEntry,
  Developer,
  Enquiry,
  FollowUp,
  LeadActivity,
  LocationItem,
  NotificationItem,
  Project,
  Property,
  ReviewItem,
  SavedSearch,
  StoredUserRecord,
  ViewingRequest,
} from './types'

export interface PortalStore {
  properties: Property[]
  projects: Project[]
  developers: Developer[]
  locations: LocationItem[]
  agents: AgentProfile[]
  users: StoredUserRecord[]
  agentApplications: AgentApplication[]
  enquiries: Enquiry[]
  viewings: ViewingRequest[]
  followUps: FollowUp[]
  activities: LeadActivity[]
  reviews: ReviewItem[]
  notifications: NotificationItem[]
  savedSearches: SavedSearch[]
  favoritesByUser: Record<number, number[]>
  auditLogs: AuditLogEntry[]
  consentLogs: ConsentLogEntry[]
  nextId: number
  seqCounters: {
    PROP: number
    LEAD: number
    VIEW: number
    DSR: number
  }
}

function createInitialStore(): PortalStore {
  const properties = structuredClone(PROPERTIES).map((p) => ({
    ...p,
    locationPrecision: p.locationPrecision || 'exact',
    documents: p.documents || [
      {
        id: `doc-brochure-${p.id}`,
        title: { en: `${p.reference} Brochure & Specification`, ar: `كتيب ومواصفات ${p.reference}` },
        filename: p.images[0] || '',
        mimeType: 'image/webp',
        accessLevel: 'public' as const,
        docType: 'brochure' as const,
      },
      {
        id: `doc-deed-${p.id}`,
        title: { en: `${p.reference} Title Deed Extract (Verified)`, ar: `مستخرج سند الملكية ${p.reference}` },
        filename: p.images[0] || '',
        mimeType: 'image/webp',
        accessLevel: 'customer' as const,
        docType: 'title_deed' as const,
      },
    ],
  }))

  const users: StoredUserRecord[] = structuredClone(DEMO_USERS).map((u) => ({
    ...u,
    mfaEnabled: false,
    sessionVersion: 1,
  }))

  return {
    properties,
    projects: structuredClone(PROJECTS),
    developers: structuredClone(DEVELOPERS),
    locations: structuredClone(LOCATIONS),
    agents: structuredClone(AGENTS),
    users,
    agentApplications: [],
    enquiries: structuredClone(INITIAL_ENQUIRIES),
    viewings: structuredClone(INITIAL_VIEWINGS),
    followUps: structuredClone(INITIAL_FOLLOW_UPS),
    activities: structuredClone(INITIAL_ACTIVITIES),
    reviews: structuredClone(INITIAL_REVIEWS).map((r) => ({ ...r, helpfulVoterIds: [] })),
    notifications: structuredClone(INITIAL_NOTIFICATIONS),
    savedSearches: structuredClone(INITIAL_SAVED_SEARCHES),
    favoritesByUser: {
      201: [19, 21],
    },
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    consentLogs: [
      {
        id: 1,
        email: 'nadia.customer@omanproperty.om',
        purpose: 'essential',
        granted: true,
        source: 'registration',
        createdAt: '2026-09-14T08:00:00.000Z',
      },
    ],
    nextId: 2000,
    seqCounters: {
      PROP: 20,
      LEAD: 110,
      VIEW: 210,
      DSR: 15,
    },
  }
}

const globalForStore = globalThis as typeof globalThis & {
  __omanPropertyStore?: PortalStore
}

export function getStore(): PortalStore {
  if (!globalForStore.__omanPropertyStore) {
    globalForStore.__omanPropertyStore = createInitialStore()
  }
  return globalForStore.__omanPropertyStore
}

export function nextStoreId(store: PortalStore): number {
  store.nextId += 1
  return store.nextId
}

export function nextStoreReference(
  store: PortalStore,
  prefix: 'PROP' | 'LEAD' | 'VIEW' | 'DSR',
): string {
  store.seqCounters[prefix] += 1
  return `${prefix}-${String(store.seqCounters[prefix]).padStart(6, '0')}`
}
