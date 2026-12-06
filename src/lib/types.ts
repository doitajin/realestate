export type Locale = 'en' | 'ar'

export interface LocalizedText {
  en: string
  ar: string
}

export type UserRole = 'customer' | 'agent' | 'admin' | 'super_admin'

export type DocumentAccessLevel = 'public' | 'customer' | 'agent' | 'admin' | 'super_admin'

export type LocationPrecision = 'exact' | 'approximate' | 'hidden'

export type PropertyPurpose = 'sale' | 'rent' | 'lease'
export type PropertyCategory = 'residential' | 'commercial' | 'land'
export type PropertyTypeSlug = 'villa' | 'apartment' | 'penthouse' | 'townhouse' | 'office' | 'plot'
export type FurnishingType = 'fully_furnished' | 'semi_furnished' | 'unfurnished'
export type PropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'reserved'
  | 'sold'
  | 'rented'

export interface PropertyDocument {
  id: string
  title: LocalizedText
  filename: string
  mimeType: string
  accessLevel: DocumentAccessLevel
  docType: 'floor_plan' | 'title_deed' | 'brochure' | 'permit'
}

export interface Property {
  id: number
  reference: string
  slug: string
  slugAr?: string
  title: LocalizedText
  shortTitle: LocalizedText
  shortDescription: LocalizedText
  description: LocalizedText
  purpose: PropertyPurpose
  category: PropertyCategory
  propertyType: PropertyTypeSlug
  listingCategory: 'premium' | 'featured' | 'standard'
  status: PropertyStatus
  visibility: 'public' | 'private'
  featured: boolean
  price: number
  priceType: 'fixed' | 'negotiable'
  pricePeriod: 'total' | 'monthly' | 'yearly'
  serviceCharge?: number
  depositAmount?: number
  locationId: number
  locationSlug: string
  locationName: LocalizedText
  latitude: number
  longitude: number
  locationPrecision?: LocationPrecision
  areaSqm: number
  plotAreaSqm?: number
  bedrooms: number | null
  bathrooms: number | null
  parkingSpaces?: number
  yearBuilt?: number
  furnishing: FurnishingType
  orientation: 'north' | 'north_east' | 'north_west' | 'east' | 'south'
  buildingCondition?: 'excellent' | 'very_good' | 'good'
  constructionQuality?: 'luxury' | 'premium' | 'standard'
  views: LocalizedText[]
  features: {
    category: LocalizedText
    items: LocalizedText[]
  }[]
  amenities: LocalizedText[]
  projectId?: number
  developerId?: number
  assignedAgentId: number
  images: string[]
  documents?: PropertyDocument[]
  rejectionReason?: string
  publishedAt: string
  ratingSummary: {
    average: number
    count: number
  }
}

export interface ProjectMilestone {
  title: LocalizedText
  status: 'completed' | 'in_progress' | 'upcoming'
  date: string
  progress: number
}

export interface Project {
  id: number
  reference: string
  slug: string
  name: LocalizedText
  shortDescription: LocalizedText
  description: LocalizedText
  developerId: number
  locationId: number
  locationName: LocalizedText
  projectType: 'residential' | 'mixed_use' | 'commercial'
  startingPrice: number
  priceRangeMax: number
  totalUnits: number
  availableUnits: number
  ownershipType: 'freehold' | 'leasehold'
  status: 'active' | 'planning' | 'completed'
  completionStatus: 'ready' | 'under_construction' | 'off_plan'
  constructionProgress: number
  featured: boolean
  heroImage: string
  gallery: string[]
  latitude: number
  longitude: number
  amenities: LocalizedText[]
  highlights: LocalizedText[]
  milestones: ProjectMilestone[]
  escrowBank?: string
  mohupRegistrationNumber?: string
  ratingSummary: {
    average: number
    count: number
  }
}

export interface Developer {
  id: number
  name: LocalizedText
  slug: string
  licenseNumber: string
  licenseExpiryDate: string
  website: string
  description: LocalizedText
  logoImage: string
  headquarters: LocalizedText
  foundedYear: number
}

export interface LocationItem {
  id: number
  name: LocalizedText
  slug: string
  type: 'governorate' | 'wilayat' | 'area' | 'community'
  parentId?: number
  description: LocalizedText
  latitude: number
  longitude: number
  image: string
  featured: boolean
}

export interface AgentProfile {
  id: number
  userId: number
  name: LocalizedText
  slug: string
  title: LocalizedText
  licenseNumber: string
  licenseExpiryDate: string
  phone: string
  whatsapp: string
  email: string
  photo: string
  bio: LocalizedText
  languages: string[]
  specialties: LocalizedText[]
  areasServed: LocalizedText[]
  yearsExperience: number
  ratingSummary: {
    average: number
    count: number
  }
}

export interface UserAccount {
  id: number
  name: LocalizedText
  email: string
  phone: string
  role: UserRole
  status: 'active' | 'pending' | 'suspended' | 'disabled'
  preferredLanguage: Locale
  mfaEnabled: boolean
  deletionRequestedAt?: string
  preferences?: {
    buyRentPreference: 'sale' | 'rent'
    budgetMin: number
    budgetMax: number
    preferredLocationIds: number[]
  }
}

export interface StoredUserRecord extends UserAccount {
  passwordHash?: string
  mfaSecret?: string
  sessionVersion: number
}

export interface AgentApplication {
  id: number
  userId?: number
  fullName: string
  email: string
  phone: string
  licenseNumber: string
  agency?: string
  experienceYears: number
  location: string
  bio: string
  status: 'pending' | 'approved' | 'rejected'
  reviewNote?: string
  createdAt: string
}

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'viewing_scheduled'
  | 'negotiating'
  | 'converted'
  | 'lost'

export interface Enquiry {
  id: number
  reference: string
  propertyId?: number
  projectId?: number
  customerId?: number
  guestName: string
  guestEmail: string
  guestPhone: string
  preferredContactMethod: 'phone' | 'whatsapp' | 'email'
  message: string
  assignedAgentId: number
  status: LeadStatus
  priority: 'low' | 'medium' | 'high' | 'urgent'
  internalNotes: string[]
  createdAt: string
}

export type ViewingStatus =
  | 'requested'
  | 'confirmed'
  | 'rescheduled'
  | 'completed'
  | 'cancelled'
  | 'no_show'

export interface ViewingRequest {
  id: number
  reference: string
  propertyId: number
  customerId: number
  customerName: string
  customerEmail: string
  assignedAgentId: number
  requestedDate: string
  requestedTime: string
  status: ViewingStatus
  customerNotes?: string
  agentNotes?: string
  createdAt: string
}

export interface FollowUp {
  id: number
  leadId: number
  agentId: number
  title: string
  priority: 'low' | 'medium' | 'high'
  dueDate: string
  dueTime?: string
  type: 'call' | 'whatsapp' | 'email' | 'meeting'
  status: 'pending' | 'in_progress' | 'completed'
}

export interface LeadActivity {
  id: number
  leadId: number
  agentId: number
  type: 'call' | 'whatsapp' | 'email' | 'meeting' | 'note' | 'viewing' | 'status_change'
  summary: string
  createdAt: string
}

export interface ReviewItem {
  id: number
  targetType: 'property' | 'agent' | 'project'
  targetId: number
  customerId: number
  customerName: string
  overall: number
  title: string
  comment: string
  status: 'pending' | 'approved' | 'rejected' | 'flagged'
  verifiedInteraction: boolean
  helpfulCount: number
  helpfulVoterIds?: number[]
  agentResponse?: string
  createdAt: string
}

export interface NotificationItem {
  id: number
  userId: number
  title: LocalizedText
  message: LocalizedText
  type: 'system' | 'lead' | 'viewing' | 'property' | 'enquiry'
  link: string
  read: boolean
  createdAt: string
}

export interface SavedSearch {
  id: number
  customerId: number
  name: string
  purpose?: PropertyPurpose
  propertyType?: PropertyTypeSlug
  locationId?: number
  minPrice?: number
  maxPrice?: number
  bedrooms?: number
  alertsEnabled: boolean
  createdAt: string
}

export interface AuditLogEntry {
  id: number
  actorName: string
  actorRole: UserRole
  action: string
  resource: string
  resourceId: string
  summary: string
  createdAt: string
}

export interface ConsentLogEntry {
  id: number
  email: string
  purpose: string
  granted: boolean
  source: string
  createdAt: string
}
