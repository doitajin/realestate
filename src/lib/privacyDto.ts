import { publicFields, toPublicReview } from './publicDto'
import { relationshipId } from './documentAccess'

const FIELDS: Record<string, string[]> = {
  enquiries: ['guestName', 'guestEmail', 'guestPhone', 'preferredContactMethod', 'enquiryType', 'unitInterest', 'message', 'status', 'reference'],
  'viewing-requests': ['requestedDate', 'status', 'customerNotes', 'customerFeedback', 'reference'],
  'saved-searches': ['name', 'purpose', 'propertyType', 'location', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'minArea', 'furnishing', 'alertsEnabled'],
  favorites: [],
  notifications: ['title', 'message', 'type', 'link', 'readAt'],
  reviews: ['status'],
  'consent-logs': ['email', 'purpose', 'granted', 'policyVersion', 'source', 'ipAddress', 'userAgent'],
  'data-subject-requests': ['reference', 'email', 'type', 'status', 'channel', 'dueAt', 'details', 'completedAt'],
  agents: ['name', 'licenseNumber', 'licenseExpiryDate', 'phone', 'email', 'bio'],
  users: ['name', 'email', 'phone', 'role', 'status', 'preferredLanguage', 'timezone',
    'buyRentPreference', 'budgetMin', 'budgetMax', 'deletionRequestedAt', 'lastLoginAt'],
}

const RELATIONS: Record<string, string[]> = {
  enquiries: ['property', 'project'],
  'viewing-requests': ['property'],
  favorites: ['property'],
  reviews: ['property', 'project', 'agent'],
  'consent-logs': ['relatedEnquiry'],
  agents: ['photo'],
}

export function toPrivacyRecord(collection: string, doc: Record<string, any>) {
  if (!FIELDS[collection]) throw new Error('Unsupported export collection')
  const dto = publicFields(doc, ['id', 'createdAt', 'updatedAt', ...FIELDS[collection]])
  for (const field of RELATIONS[collection] ?? []) dto[field] = relationshipId(doc[field])
  if (collection === 'reviews') Object.assign(dto, toPublicReview(doc))
  if (collection === 'users' || collection === 'enquiries') {
    dto.consent = publicFields(doc.consent, ['privacyAccepted', 'shareWithPartners', 'marketingOptIn',
      'aiProcessingAccepted', 'policyVersion', 'consentedAt'])
  }
  if (collection === 'users') {
    dto.preferredLocations = Array.isArray(doc.preferredLocations)
      ? doc.preferredLocations.filter((value: unknown) => typeof value === 'string') : []
  }
  return dto
}
