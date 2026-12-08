import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly, isAdminOrAgent } from '@/access'
import {
  generatePropertySlug,
  setPropertyReferenceAndDates,
  enforceStatusTransition,
  syncPrimaryAgent,
  applyPropertyDefaults,
  revalidatePropertyCaches,
  defaultAssignedAgent,
  writePropertyAudit,
} from '@/hooks/property.hooks'
import { syncPropertyToQdrant } from '@/hooks/qdrant.hooks'
import { notifySavedSearchMatches } from '@/hooks/savedSearchAlerts'
import { collections as labels } from '@/i18n'

import { propertyListingTab } from './tabs/propertyListingTab'
import { priceCostsTab } from './tabs/priceCostsTab'
import { locationAddressTab } from './tabs/locationAddressTab'
import { propertySizeTab } from './tabs/propertySizeTab'
import { roomsSpacesTab } from './tabs/roomsSpacesTab'
import { buildingDetailsTab } from './tabs/buildingDetailsTab'
import { amenitiesExtrasTab } from './tabs/amenitiesExtrasTab'
import { availabilityTab } from './tabs/availabilityTab'
import { photosVideosFilesTab } from './tabs/photosVideosFilesTab'
import { agentAssignmentTab } from './tabs/agentAssignmentTab'
import { internalAdminTab } from './tabs/internalAdminTab'
import { ratingsReviewsTab } from './tabs/ratingsReviewsTab'

/**
 * Properties collection.
 *
 * The field surface is ~1400 lines across 12 admin tabs, so each tab lives in
 * its own module under `./tabs/`. Tab order below is the admin UI order and must
 * be preserved; the modules are otherwise independent (their only cross-field
 * coupling is `condition: (data) => data?.category === …`, which matches on the
 * field name `category` and so survives the split).
 */
export const Properties: CollectionConfig = {
  slug: 'properties',
  labels: { singular: { en: labels['properties'].labels.singular.en, ar: labels['properties'].labels.singular.ar }, plural: { en: labels['properties'].labels.plural.en, ar: labels['properties'].labels.plural.ar } },
  admin: {
    useAsTitle: 'title',
    group: labels['properties'].group,
    defaultColumns: ['title', 'status', 'purpose', 'price', 'location', 'assignedAgent'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'status' },
        },
      ],
    },
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user || user.role === 'customer') {
        return { status: { equals: 'published' }, visibility: { equals: 'public' } }
      }
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') return { assignedAgent: { equals: user.id } } as any
      return false
    },
    create: isAdminOrAgent,
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') return { assignedAgent: { equals: user.id } } as any
      return false
    },
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        propertyListingTab,
        priceCostsTab,
        locationAddressTab,
        propertySizeTab,
        roomsSpacesTab,
        buildingDetailsTab,
        amenitiesExtrasTab,
        availabilityTab,
        photosVideosFilesTab,
        agentAssignmentTab,
        internalAdminTab,
        ratingsReviewsTab,
      ],
    },
  ],
  hooks: {
    beforeValidate: [generatePropertySlug, enforceStatusTransition],
    beforeChange: [
      applyPropertyDefaults,
      setPropertyReferenceAndDates,
      syncPrimaryAgent,
      defaultAssignedAgent,
    ],
    afterChange: [
      syncPropertyToQdrant,
      notifySavedSearchMatches,
      revalidatePropertyCaches,
      writePropertyAudit,
    ],
  },
  timestamps: true,
}
