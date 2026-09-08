import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

/**
 * Append-only proof of consent.
 *
 * Oman PDPL (Art. 5 and the Executive Regulations) requires the controller to
 * be able to *demonstrate* that consent was freely given, informed, specific
 * and unambiguous. A single boolean on a user row cannot prove that at a later
 * date, so every grant *and* withdrawal is written here with the notice
 * version, timestamp, source and request metadata.
 *
 * Rows are never updated or deleted — a withdrawal is a new row with
 * `granted: false`.
 *
 * See docs/oman-regulatory-compliance-audit.md §1.1.
 */
export const ConsentLogs: CollectionConfig = {
  slug: 'consent-logs',
  labels: {
    singular: {
      en: labels['consent-logs'].labels.singular.en,
      ar: labels['consent-logs'].labels.singular.ar,
    },
    plural: {
      en: labels['consent-logs'].labels.plural.en,
      ar: labels['consent-logs'].labels.plural.ar,
    },
  },
  admin: {
    useAsTitle: 'purpose',
    group: labels['consent-logs'].group,
    defaultColumns: ['purpose', 'email', 'granted', 'policyVersion', 'createdAt'],
    listSearchableFields: ['email', 'purpose', 'source'],
    description: labels['consent-logs'].descriptions.collection,
  },
  access: {
    // Only compliance staff (admin+) may read the register. Writes go through
    // the Local API with overrideAccess from /api/consent.
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'subject',
          type: 'relationship',
          relationTo: 'users',
          index: true,
          admin: { width: '50%' },
          label: labels['consent-logs'].fields.subject,
        },
        {
          name: 'email',
          type: 'email',
          index: true,
          admin: {
            width: '50%',
            description: {
              en: 'Kept in addition to the user link so guest consents remain provable after any account deletion.',
              ar: 'يُحفظ بالإضافة إلى رابط المستخدم ليبقى إثبات موافقة الزوار قائماً بعد حذف الحساب.',
            },
          },
          label: labels['consent-logs'].fields.email,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'purpose',
          type: 'select',
          required: true,
          index: true,
          admin: { width: '33.333%' },
          label: labels['consent-logs'].fields.purpose,
          options: [
            {
              label: labels['consent-logs'].options.purpose.essential,
              value: 'essential',
            },
            {
              label: labels['consent-logs'].options.purpose.marketing,
              value: 'marketing',
            },
            {
              label: labels['consent-logs'].options.purpose.data_sharing,
              value: 'data_sharing',
            },
            {
              label: labels['consent-logs'].options.purpose.ai_processing,
              value: 'ai_processing',
            },
            {
              label: labels['consent-logs'].options.purpose.analytics,
              value: 'analytics',
            },
          ],
        },
        {
          name: 'granted',
          type: 'checkbox',
          required: true,
          admin: { width: '33.333%' },
          label: labels['consent-logs'].fields.granted,
        },
        {
          name: 'policyVersion',
          type: 'text',
          admin: { width: '33.333%' },
          label: labels['consent-logs'].fields.policyVersion,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'source',
          type: 'text',
          admin: { width: '50%' },
          label: labels['consent-logs'].fields.source,
        },
        {
          name: 'relatedEnquiry',
          type: 'relationship',
          relationTo: 'enquiries',
          admin: { width: '50%' },
          label: labels['consent-logs'].fields.relatedEnquiry,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ipAddress',
          type: 'text',
          admin: { width: '50%' },
          label: labels['consent-logs'].fields.ipAddress,
        },
        {
          name: 'userAgent',
          type: 'text',
          admin: { width: '50%' },
          label: labels['consent-logs'].fields.userAgent,
        },
      ],
    },
  ],
}
