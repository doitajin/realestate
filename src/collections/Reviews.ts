import type { CollectionConfig } from 'payload'
import { fieldAdminOnly, isAuthenticated, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import {
  normalizeReviewTarget,
  enforceReviewRules,
  stampReviewModeration,
  syncRatingSummaryAfterChange,
  syncRatingSummaryAfterDelete,
} from '@/hooks/review.hooks'

const L = labels['reviews']

/** Builds a 1–5 criteria score field, labelled from the i18n catalogue. */
const score = (group: 'propertyCriteria' | 'agentCriteria' | 'projectCriteria', name: string) => ({
  name,
  type: 'number' as const,
  min: 1,
  max: 5,
  label: L.fields[`${group}.fields.${name}`],
})

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: {
    singular: L.labels.singular,
    plural: L.labels.plural,
  },
  admin: {
    useAsTitle: 'title',
    group: L.group,
    defaultColumns: ['title', 'targetType', 'overall', 'status', 'customer', 'createdAt'],
    description: L.descriptions.collection,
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
      if (!user) return { status: { equals: 'approved' } } as any
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'customer') {
        return {
          or: [{ status: { equals: 'approved' } }, { customer: { equals: user.id } }],
        } as any
      }
      if (user.role === 'agent') {
        return {
          or: [{ status: { equals: 'approved' } }, { agent: { equals: user.id } }],
        } as any
      }
      return { status: { equals: 'approved' } } as any
    },
    create: isAuthenticated,
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'customer') {
        return { and: [{ customer: { equals: user.id } }, { status: { equals: 'pending' } }] } as any
      }
      return false
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin') return true
      if (user.role === 'customer') {
        return { and: [{ customer: { equals: user.id } }, { status: { equals: 'pending' } }] } as any
      }
      return false
    },
  },
  hooks: {
    beforeValidate: [normalizeReviewTarget, enforceReviewRules],
    beforeChange: [stampReviewModeration],
    afterChange: [syncRatingSummaryAfterChange],
    afterDelete: [syncRatingSummaryAfterDelete],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'targetType',
          type: 'select',
          required: true,
          index: true,
          label: L.fields.targetType,
          options: [
            { label: L.options.targetType.property, value: 'property' },
            { label: L.options.targetType.agent, value: 'agent' },
            { label: L.options.targetType.project, value: 'project' },
          ],
          admin: {
            width: '25%',
            readOnly: true,
            description: L.descriptions.targetType,
          },
        },
        {
          name: 'property',
          type: 'relationship',
          relationTo: 'properties',
          index: true,
          label: L.fields.property,
          admin: { width: '25%', condition: (data) => (data as any)?.targetType !== 'agent' && (data as any)?.targetType !== 'project' },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'agent',
          type: 'relationship',
          relationTo: 'users',
          index: true,
          filterOptions: { role: { equals: 'agent' } },
          label: L.fields.agent,
          admin: { width: '25%', condition: (data) => (data as any)?.targetType === 'agent' },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'project',
          type: 'relationship',
          relationTo: 'projects',
          index: true,
          label: L.fields.project,
          admin: { width: '25%', condition: (data) => (data as any)?.targetType === 'project' },
          access: { update: fieldAdminOnly },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'customer',
          type: 'relationship',
          relationTo: 'users',
          required: true,
          index: true,
          label: L.fields.customer,
          admin: { width: '50%', readOnly: true },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'overall',
          type: 'number',
          required: true,
          index: true,
          min: 1,
          max: 5,
          label: L.fields.overall,
          admin: {
            width: '50%',
            description: L.descriptions.overall,
          },
        },
      ],
    },
    {
      name: 'title',
      type: 'text',
      maxLength: 120,
      localized: true,
      label: L.fields.title,
      admin: {
        description: L.descriptions.title,
      },
    },
    {
      name: 'comment',
      type: 'textarea',
      required: true,
      maxLength: 1000,
      minLength: 20,
      localized: true,
      label: L.fields.comment,
      admin: {
        description: L.descriptions.comment,
      },
    },
    {
      name: 'propertyCriteria',
      type: 'group',
      label: L.fields.propertyCriteria,
      admin: { condition: (data) => (data as any)?.targetType === 'property' },
      fields: [
        {
          type: 'row',
          fields: [
            score('propertyCriteria', 'value'),
            score('propertyCriteria', 'location'),
          ],
        },
        {
          type: 'row',
          fields: [
            score('propertyCriteria', 'condition'),
            score('propertyCriteria', 'accuracy'),
          ],
        },
      ],
    },
    {
      name: 'agentCriteria',
      type: 'group',
      label: L.fields.agentCriteria,
      admin: { condition: (data) => (data as any)?.targetType === 'agent' },
      fields: [
        {
          type: 'row',
          fields: [
            score('agentCriteria', 'responsiveness'),
            score('agentCriteria', 'knowledge'),
          ],
        },
        {
          type: 'row',
          fields: [score('agentCriteria', 'professionalism')],
        },
      ],
    },
    {
      name: 'projectCriteria',
      type: 'group',
      label: L.fields.projectCriteria,
      admin: { condition: (data) => (data as any)?.targetType === 'project' },
      fields: [
        {
          type: 'row',
          fields: [
            score('projectCriteria', 'value'),
            score('projectCriteria', 'amenities'),
          ],
        },
        {
          type: 'row',
          fields: [
            score('projectCriteria', 'constructionQuality'),
            score('projectCriteria', 'location'),
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          required: true,
          index: true,
          defaultValue: 'pending',
          label: L.fields.status,
          options: [
            { label: L.options.status.pending, value: 'pending' },
            { label: L.options.status.approved, value: 'approved' },
            { label: L.options.status.rejected, value: 'rejected' },
            { label: L.options.status.flagged, value: 'flagged' },
          ],
          access: { update: fieldAdminOnly },
          admin: {
            width: '50%',
            description: L.descriptions.status,
          },
        },
        {
          name: 'verifiedInteraction',
          type: 'checkbox',
          defaultValue: false,
          label: L.fields.verifiedInteraction,
          admin: { width: '50%', readOnly: true },
          access: { update: fieldAdminOnly },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'sourceViewing', type: 'relationship', relationTo: 'viewing-requests', label: L.fields.sourceViewing, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
        { name: 'sourceEnquiry', type: 'relationship', relationTo: 'enquiries', label: L.fields.sourceEnquiry, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
      ],
    },
    {
      type: 'collapsible',
      label: L.fields.moderationSection,
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'moderatedBy', type: 'relationship', relationTo: 'users', label: L.fields.moderatedBy, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
            { name: 'moderatedAt', type: 'date', label: L.fields.moderatedAt, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
          ],
        },
        {
          name: 'moderationNote',
          type: 'textarea',
          label: L.fields.moderationNote,
          access: { read: fieldAdminOnly, update: fieldAdminOnly },
          admin: {
            description: L.descriptions.moderationNote,
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'helpfulCount',
          type: 'number',
          defaultValue: 0,
          min: 0,
          label: L.fields.helpfulCount,
          admin: { width: '50%', readOnly: true },
        },
        {
          name: 'helpfulVoters',
          type: 'json',
          label: L.fields.helpfulVoters,
          admin: { hidden: true, readOnly: true },
          defaultValue: [],
        },
      ],
    },
    {
      type: 'collapsible',
      label: L.fields.responseSection,
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'responseBody',
          type: 'textarea',
          maxLength: 1000,
          localized: true,
          label: L.fields.responseBody,
          admin: {
            description: L.descriptions.responseBody,
          },
        },
        {
          type: 'row',
          fields: [
            { name: 'responseBy', type: 'relationship', relationTo: 'users', label: L.fields.responseBy, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
            { name: 'responseAt', type: 'date', label: L.fields.responseAt, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
          ],
        },
      ],
    },
  ],
}
