import type { CollectionConfig } from 'payload'
import {
  isPublic,
  permCreate,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldAdminOnly,
  fieldWriteAdmin,
  getScopeFilter,
} from '@/access'
import { generatePropertySlug, setPropertyReferenceAndDates } from '@/hooks/property.hooks'
import { writeAudit } from '@/lib/audit'

export const Properties: CollectionConfig = {
  slug: 'properties',
  admin: {
    useAsTitle: 'title',
    group: 'Inventory',
    defaultColumns: ['title', 'status', 'purpose', 'price', 'location', 'assignedAgent'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')) {
        // Agents with a restricted scope only see properties assigned to them.
        const scope = getScopeFilter(user as any, 'assignedAgent')
        return scope ?? true
      }
      // Public / customers see only published, publicly-visible properties
      return { status: { equals: 'published' }, visibility: { equals: 'public' } }
    },
    create: permCreate('properties'),
    update: ({ req: { user }, data }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      // Agents can update their assigned properties
      return { assignedAgent: { equals: user.id } }
    },
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'reference',
      type: 'text',
      unique: true,
      index: true,
      admin: { readOnly: true },
      access: { update: fieldAdminOnly },
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
      index: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'shortDescription',
      type: 'textarea',
      localized: true,
    },
    {
      name: 'description',
      type: 'richText',
      localized: true,
    },
    {
      name: 'purpose',
      type: 'select',
      options: [
        { label: 'Sale', value: 'sale' },
        { label: 'Rent', value: 'rent' },
      ],
      defaultValue: 'sale',
      required: true,
      index: true,
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Residential', value: 'residential' },
        { label: 'Commercial', value: 'commercial' },
        { label: 'Land', value: 'land' },
      ],
      index: true,
    },
    {
      name: 'propertyType',
      type: 'relationship',
      relationTo: 'property-types',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending Review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Published', value: 'published' },
        { label: 'Reserved', value: 'reserved' },
        { label: 'Sold', value: 'sold' },
        { label: 'Rented', value: 'rented' },
        { label: 'Expired', value: 'expired' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Archived', value: 'archived' },
      ],
      defaultValue: 'draft',
      required: true,
      index: true,
      access: { update: fieldWriteAdmin },
    },
    {
      name: 'visibility',
      type: 'select',
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Private', value: 'private' },
      ],
      defaultValue: 'public',
      required: true,
    },
    {
      name: 'rejectionReason',
      type: 'textarea',
      access: { read: fieldInternalOnly, update: fieldInternalOnly },
    },
    {
      name: 'price',
      type: 'number',
      required: true,
      index: true,
      min: 0,
    },
    {
      name: 'currency',
      type: 'select',
      options: [{ label: 'OMR', value: 'OMR' }],
      defaultValue: 'OMR',
      required: true,
    },
    {
      name: 'pricePeriod',
      type: 'select',
      options: [
        { label: 'Total', value: 'total' },
        { label: 'Monthly', value: 'monthly' },
        { label: 'Yearly', value: 'yearly' },
        { label: 'Weekly', value: 'weekly' },
        { label: 'Daily', value: 'daily' },
      ],
      defaultValue: 'total',
    },
    {
      name: 'originalPrice',
      type: 'number',
      min: 0,
    },
    {
      name: 'bedrooms',
      type: 'number',
      min: 0,
      index: true,
    },
    {
      name: 'bathrooms',
      type: 'number',
      min: 0,
      index: true,
    },
    {
      name: 'area',
      type: 'number',
      min: 0,
      index: true,
    },
    {
      name: 'plotArea',
      type: 'number',
      min: 0,
    },
    {
      name: 'furnishing',
      type: 'select',
      options: [
        { label: 'Unfurnished', value: 'unfurnished' },
        { label: 'Semi Furnished', value: 'semi_furnished' },
        { label: 'Fully Furnished', value: 'fully_furnished' },
      ],
    },
    {
      name: 'condition',
      type: 'select',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Excellent', value: 'excellent' },
        { label: 'Good', value: 'good' },
        { label: 'Needs Renovation', value: 'needs_renovation' },
      ],
    },
    {
      name: 'completionStatus',
      type: 'select',
      options: [
        { label: 'Ready', value: 'ready' },
        { label: 'Under Construction', value: 'under_construction' },
        { label: 'Off Plan', value: 'off_plan' },
      ],
    },
    {
      name: 'location',
      type: 'relationship',
      relationTo: 'locations',
      required: true,
      index: true,
    },
    {
      name: 'project',
      type: 'relationship',
      relationTo: 'projects',
      index: true,
    },
    {
      name: 'developer',
      type: 'relationship',
      relationTo: 'developers',
      index: true,
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      filterOptions: { role: { equals: 'agent' } },
    },
    {
      name: 'latitude',
      type: 'number',
      min: -90,
      max: 90,
    },
    {
      name: 'longitude',
      type: 'number',
      min: -180,
      max: 180,
    },
    {
      name: 'locationPrecision',
      type: 'select',
      options: [
        { label: 'Exact', value: 'exact' },
        { label: 'Approximate', value: 'approximate' },
        { label: 'Hidden', value: 'hidden' },
      ],
      defaultValue: 'exact',
    },
    {
      name: 'amenities',
      type: 'relationship',
      relationTo: 'amenities',
      hasMany: true,
    },
    {
      name: 'features',
      type: 'relationship',
      relationTo: 'amenities',
      hasMany: true,
    },
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      index: true,
    },
    {
      name: 'featuredUntil',
      type: 'date',
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { readOnly: true },
    },
    {
      name: 'expiresAt',
      type: 'date',
    },
    {
      name: 'internalNotes',
      type: 'textarea',
      access: { read: fieldInternalOnly, update: fieldInternalOnly },
    },
  ],
  hooks: {
    beforeValidate: [generatePropertySlug],
    beforeChange: [setPropertyReferenceAndDates],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        if (operation === 'update') {
          if (previousDoc?.status !== doc.status) {
            if (doc.status === 'published') {
              await writeAudit(req.payload, {
                actor: req.user,
                action: 'property_published',
                resource: 'properties',
                resourceId: doc.id,
                oldValue: { status: previousDoc?.status },
                newValue: { status: doc.status },
                req,
              })
            } else if (doc.status === 'archived') {
              await writeAudit(req.payload, {
                actor: req.user,
                action: 'property_archived',
                resource: 'properties',
                resourceId: doc.id,
                oldValue: { status: previousDoc?.status },
                newValue: { status: doc.status },
                req,
              })
            }
          }
          if (previousDoc?.price !== doc.price) {
            await writeAudit(req.payload, {
              actor: req.user,
              action: 'price_changed',
              resource: 'properties',
              resourceId: doc.id,
              oldValue: { price: previousDoc?.price },
              newValue: { price: doc.price },
              req,
            })
          }
        }
        return doc
      },
    ],
  },
  timestamps: true,
}
