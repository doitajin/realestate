import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { fieldAdminOnly } from '@/access'

export const availabilityTab: Tab = {
  label: labels['properties'].tabs.availability,
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'availabilityStatus',
          type: 'select',
          label: labels['properties'].fields['availabilityStatus'],
          options: [
            { label: labels['properties'].options['availabilityStatus']['vacant'], value: 'vacant' },
            { label: labels['properties'].options['availabilityStatus']['occupied'], value: 'occupied' },
            { label: labels['properties'].options['availabilityStatus']['available_soon'], value: 'available_soon' },
            { label: labels['properties'].options['availabilityStatus']['under_offer'], value: 'under_offer' },
            { label: labels['properties'].options['availabilityStatus']['reserved'], value: 'reserved' },
          ],
          defaultValue: 'vacant',
          index: true,
          admin: { width: '50%', description: labels['properties'].descriptions['availabilityStatus'] },
        },
        {
          name: 'publicationStatus',
          type: 'select',
          label: labels['properties'].fields['publicationStatus'],
          options: [
            { label: labels['properties'].options['publicationStatus']['draft'], value: 'draft' },
            { label: labels['properties'].options['publicationStatus']['pending_review'], value: 'pending_review' },
            { label: labels['properties'].options['publicationStatus']['approved'], value: 'approved' },
            { label: labels['properties'].options['publicationStatus']['published'], value: 'published' },
            { label: labels['properties'].options['publicationStatus']['paused'], value: 'paused' },
            { label: labels['properties'].options['publicationStatus']['archived'], value: 'archived' },
          ],
          defaultValue: 'draft',
          index: true,
          access: { create: fieldAdminOnly, update: fieldAdminOnly },
          admin: { width: '50%', description: labels['properties'].descriptions['publicationStatus'] },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'verificationStatus',
          type: 'select',
          label: labels['properties'].fields['verificationStatus'],
          options: [
            { label: labels['properties'].options['verificationStatus']['unverified'], value: 'unverified' },
            { label: labels['properties'].options['verificationStatus']['verified'], value: 'verified' },
            { label: labels['properties'].options['verificationStatus']['rejected'], value: 'rejected' },
          ],
          defaultValue: 'unverified',
          index: true,
          access: { create: fieldAdminOnly, update: fieldAdminOnly },
          admin: { width: '50%', description: labels['properties'].descriptions['verificationStatus'] },
        },
        {
          name: 'occupancyStatus',
          type: 'select',
          label: labels['properties'].fields['occupancyStatus'],
          options: [
            { label: labels['properties'].options['occupancyStatus']['vacant'], value: 'vacant' },
            { label: labels['properties'].options['occupancyStatus']['occupied'], value: 'occupied' },
            { label: labels['properties'].options['occupancyStatus']['available_soon'], value: 'available_soon' },
            { label: labels['properties'].options['occupancyStatus']['under_offer'], value: 'under_offer' },
            { label: labels['properties'].options['occupancyStatus']['reserved'], value: 'reserved' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['occupancyStatus'] },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'availableFrom', type: 'date', label: labels['properties'].fields['availableFrom'], admin: { width: '50%', description: labels['properties'].descriptions['availableFrom'] } },
        { name: 'availableTo', type: 'date', label: labels['properties'].fields['availableTo'], admin: { width: '50%', description: labels['properties'].descriptions['availableTo'] } },
      ],
    },
    {
      name: 'tenantStatus',
      type: 'select',
      label: labels['properties'].fields['tenantStatus'],
      options: [
        { label: labels['properties'].options['tenantStatus']['none'], value: 'none' },
        { label: labels['properties'].options['tenantStatus']['active'], value: 'active' },
        { label: labels['properties'].options['tenantStatus']['notice_period'], value: 'notice_period' },
      ],
      defaultValue: 'none',
      admin: { description: labels['properties'].descriptions['tenantStatus'] },
    },
  ],
}
