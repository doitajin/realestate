import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

/**
 * Personal data breach register.
 *
 * Oman PDPL requires the controller to notify the regulator (MTCIT) within
 * **72 hours** of becoming aware of a breach that poses a risk to data
 * subjects, and to notify the affected subjects themselves where the breach is
 * likely to result in serious harm.
 *
 * `dueAt` is derived from `detectedAt + 72h` by a beforeChange hook so the
 * admin list can be filtered/sorted on the statutory deadline.
 *
 * See docs/oman-regulatory-compliance-audit.md §1.5 and SECURITY.md.
 */
const HOURS_72_MS = 72 * 60 * 60 * 1000

export const BreachLogs: CollectionConfig = {
  slug: 'breach-logs',
  labels: {
    singular: {
      en: labels['breach-logs'].labels.singular.en,
      ar: labels['breach-logs'].labels.singular.ar,
    },
    plural: {
      en: labels['breach-logs'].labels.plural.en,
      ar: labels['breach-logs'].labels.plural.ar,
    },
  },
  admin: {
    useAsTitle: 'reference',
    group: labels['breach-logs'].group,
    defaultColumns: ['reference', 'detectedAt', 'severity', 'status', 'dueAt'],
    listSearchableFields: ['reference', 'description'],
    description: labels['breach-logs'].descriptions.collection,
  },
  access: {
    // Breach records are restricted to super_admin/admin — they are legally
    // sensitive and must not leak to agents or customers.
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    update: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    delete: ({ req: { user } }) => !!user && user.role === 'super_admin',
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        const detected = data?.detectedAt ? new Date(data.detectedAt) : null
        if (detected && !Number.isNaN(detected.getTime())) {
          data.dueAt = new Date(detected.getTime() + HOURS_72_MS).toISOString()
        }
        if (operation === 'create' && !data.reference) {
          const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
          data.reference = `BR-${stamp}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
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
          admin: { width: '50%', readOnly: true },
          label: labels['breach-logs'].fields.reference,
        },
        {
          name: 'reportedBy',
          type: 'relationship',
          relationTo: 'users',
          admin: { width: '50%' },
          label: labels['breach-logs'].fields.reportedBy,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'detectedAt',
          type: 'date',
          required: true,
          index: true,
          admin: { width: '33.333%', date: { pickerAppearance: 'dayAndTime' } },
          label: labels['breach-logs'].fields.detectedAt,
        },
        {
          name: 'occurredAt',
          type: 'date',
          admin: { width: '33.333%', date: { pickerAppearance: 'dayAndTime' } },
          label: labels['breach-logs'].fields.occurredAt,
        },
        {
          name: 'dueAt',
          type: 'date',
          admin: {
            width: '33.333%',
            readOnly: true,
            date: { pickerAppearance: 'dayAndTime' },
            description: {
              en: 'Statutory 72-hour notification deadline, derived from the detection time.',
              ar: 'المهلة القانونية للإبلاغ (72 ساعة) محسوبة من وقت الاكتشاف.',
            },
          },
          label: labels['breach-logs'].fields.dueAt,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'severity',
          type: 'select',
          required: true,
          defaultValue: 'medium',
          index: true,
          admin: { width: '50%' },
          label: labels['breach-logs'].fields.severity,
          options: [
            { label: labels['breach-logs'].options.severity.low, value: 'low' },
            { label: labels['breach-logs'].options.severity.medium, value: 'medium' },
            { label: labels['breach-logs'].options.severity.high, value: 'high' },
            { label: labels['breach-logs'].options.severity.critical, value: 'critical' },
          ],
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'open',
          index: true,
          admin: { width: '50%' },
          label: labels['breach-logs'].fields.status,
          options: [
            { label: labels['breach-logs'].options.status.open, value: 'open' },
            { label: labels['breach-logs'].options.status.assessing, value: 'assessing' },
            {
              label: labels['breach-logs'].options.status.regulator_notified,
              value: 'regulator_notified',
            },
            {
              label: labels['breach-logs'].options.status.subjects_notified,
              value: 'subjects_notified',
            },
            { label: labels['breach-logs'].options.status.closed, value: 'closed' },
          ],
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      label: labels['breach-logs'].fields.description,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dataCategories',
          type: 'text',
          admin: { width: '50%' },
          label: labels['breach-logs'].fields.dataCategories,
        },
        {
          name: 'affectedEstimate',
          type: 'number',
          min: 0,
          admin: { width: '50%' },
          label: labels['breach-logs'].fields.affectedEstimate,
        },
      ],
    },
    {
      name: 'riskAssessment',
      type: 'textarea',
      label: labels['breach-logs'].fields.riskAssessment,
    },
    {
      name: 'containmentActions',
      type: 'textarea',
      label: labels['breach-logs'].fields.containmentActions,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'regulatorNotifiedAt',
          type: 'date',
          admin: { width: '33.333%', date: { pickerAppearance: 'dayAndTime' } },
          label: labels['breach-logs'].fields.regulatorNotifiedAt,
        },
        {
          name: 'regulatorReference',
          type: 'text',
          admin: { width: '33.333%' },
          label: labels['breach-logs'].fields.regulatorReference,
        },
        {
          name: 'subjectsNotifiedAt',
          type: 'date',
          admin: { width: '33.333%', date: { pickerAppearance: 'dayAndTime' } },
          label: labels['breach-logs'].fields.subjectsNotifiedAt,
        },
      ],
    },
    {
      name: 'notificationMethod',
      type: 'text',
      label: labels['breach-logs'].fields.notificationMethod,
    },
  ],
}
