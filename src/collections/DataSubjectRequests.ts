import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

/**
 * Data subject request (DSR) register.
 *
 * Oman PDPL gives data subjects the rights of access, correction, deletion,
 * portability and restriction of processing. The controller must respond to a
 * written request within **45 days**.
 *
 * Self-service requests (data export / account deletion in the customer
 * dashboard) also land here so the register is complete; `dueAt` is derived
 * from `createdAt + 45 days`.
 *
 * See docs/oman-regulatory-compliance-audit.md §1.3.
 */
const DAYS_45_MS = 45 * 24 * 60 * 60 * 1000

export const DataSubjectRequests: CollectionConfig = {
  slug: 'data-subject-requests',
  labels: {
    singular: {
      en: labels['data-subject-requests'].labels.singular.en,
      ar: labels['data-subject-requests'].labels.singular.ar,
    },
    plural: {
      en: labels['data-subject-requests'].labels.plural.en,
      ar: labels['data-subject-requests'].labels.plural.ar,
    },
  },
  admin: {
    useAsTitle: 'reference',
    group: labels['data-subject-requests'].group,
    defaultColumns: ['reference', 'type', 'status', 'dueAt', 'email'],
    listSearchableFields: ['reference', 'email'],
    description: labels['data-subject-requests'].descriptions.collection,
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      // A data subject may follow their own requests.
      return { subject: { equals: user.id } }
    },
    create: () => false,
    update: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    delete: ({ req: { user } }) => !!user && user.role === 'super_admin',
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create') {
          const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
          if (!data.reference) {
            data.reference = `DSR-${stamp}-${Math.random()
              .toString(36)
              .slice(2, 7)
              .toUpperCase()}`
          }
          if (!data.dueAt) {
            data.dueAt = new Date(Date.now() + DAYS_45_MS).toISOString()
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'reference',
          type: 'text',
          admin: { width: '33.333%', readOnly: true },
          label: labels['data-subject-requests'].fields.reference,
        },
        {
          name: 'subject',
          type: 'relationship',
          relationTo: 'users',
          index: true,
          admin: { width: '33.333%' },
          label: labels['data-subject-requests'].fields.subject,
        },
        {
          name: 'email',
          type: 'email',
          index: true,
          admin: { width: '33.333%' },
          label: labels['data-subject-requests'].fields.email,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'select',
          required: true,
          index: true,
          admin: { width: '25%' },
          label: labels['data-subject-requests'].fields.type,
          options: [
            { label: labels['data-subject-requests'].options.type.access, value: 'access' },
            {
              label: labels['data-subject-requests'].options.type.correction,
              value: 'correction',
            },
            {
              label: labels['data-subject-requests'].options.type.deletion,
              value: 'deletion',
            },
            {
              label: labels['data-subject-requests'].options.type.portability,
              value: 'portability',
            },
            {
              label: labels['data-subject-requests'].options.type.restriction,
              value: 'restriction',
            },
          ],
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'received',
          index: true,
          admin: { width: '25%' },
          label: labels['data-subject-requests'].fields.status,
          options: [
            {
              label: labels['data-subject-requests'].options.status.received,
              value: 'received',
            },
            {
              label: labels['data-subject-requests'].options.status.in_progress,
              value: 'in_progress',
            },
            {
              label: labels['data-subject-requests'].options.status.completed,
              value: 'completed',
            },
            {
              label: labels['data-subject-requests'].options.status.refused,
              value: 'refused',
            },
          ],
        },
        {
          name: 'channel',
          type: 'select',
          defaultValue: 'self_service',
          admin: { width: '25%' },
          label: labels['data-subject-requests'].fields.channel,
          options: [
            {
              label: labels['data-subject-requests'].options.channel.self_service,
              value: 'self_service',
            },
            { label: labels['data-subject-requests'].options.channel.email, value: 'email' },
            { label: labels['data-subject-requests'].options.channel.phone, value: 'phone' },
            {
              label: labels['data-subject-requests'].options.channel.in_person,
              value: 'in_person',
            },
          ],
        },
        {
          name: 'dueAt',
          type: 'date',
          admin: {
            width: '25%',
            date: { pickerAppearance: 'dayAndTime' },
            description: {
              en: 'Statutory 45-day response deadline, derived when the request is received.',
              ar: 'المهلة القانونية للرد (45 يومًا) تُحسب عند استلام الطلب.',
            },
          },
          label: labels['data-subject-requests'].fields.dueAt,
        },
      ],
    },
    {
      name: 'details',
      type: 'textarea',
      label: labels['data-subject-requests'].fields.details,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'handledBy',
          type: 'relationship',
          relationTo: 'users',
          admin: { width: '33.333%' },
          label: labels['data-subject-requests'].fields.handledBy,
        },
        {
          name: 'completedAt',
          type: 'date',
          admin: { width: '33.333%', date: { pickerAppearance: 'dayAndTime' } },
          label: labels['data-subject-requests'].fields.completedAt,
        },
      ],
    },
    {
      name: 'outcome',
      type: 'textarea',
      label: labels['data-subject-requests'].fields.outcome,
    },
  ],
}
