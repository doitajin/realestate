import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { PayloadAiPluginLexicalEditorFeature } from '@ai-stack/payloadcms'
import {
  isPublic,
  permCreate,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldAdminOnly,
  fieldWriteAdmin,
  getScopeFilter,
} from '@/access'
import { generatePropertySlug, setPropertyReferenceAndDates, enforceStatusTransition, syncPrimaryAgent } from '@/hooks/property.hooks'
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
      type: 'tabs',
      tabs: [
        // ---------- Step 1: Basic Info ----------
        {
          label: 'Basic Info',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  localized: true,
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'shortTitle',
                  type: 'text',
                  localized: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'externalReference',
                  type: 'text',
                  index: true,
                  admin: { width: '50%' },
                },
              ],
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
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  PayloadAiPluginLexicalEditorFeature(),
                ],
              }),
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'purpose',
                  type: 'select',
                  options: [
                    { label: 'Sale', value: 'sale' },
                    { label: 'Rent', value: 'rent' },
                    { label: 'Lease', value: 'lease' },
                  ],
                  defaultValue: 'sale',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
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
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'propertyType',
                  type: 'relationship',
                  relationTo: 'property-types',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'propertySubtype',
                  type: 'relationship',
                  relationTo: 'property-subtypes',
                  index: true,
                  filterOptions: ({ data }) =>
                    data?.propertyType ? { parentType: { equals: data.propertyType } } : true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'listingCategory',
                  type: 'select',
                  options: [
                    { label: 'Standard', value: 'standard' },
                    { label: 'Featured', value: 'featured' },
                    { label: 'Premium', value: 'premium' },
                    { label: 'New Launch', value: 'new_launch' },
                  ],
                  defaultValue: 'standard',
                  admin: { width: '50%' },
                },
                {
                  name: 'listingSource',
                  type: 'select',
                  options: [
                    { label: 'Website', value: 'website' },
                    { label: 'Agent', value: 'agent' },
                    { label: 'Import', value: 'import' },
                    { label: 'Portal', value: 'portal' },
                  ],
                  defaultValue: 'website',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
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
                    { label: 'Leased', value: 'leased' },
                    { label: 'Withdrawn', value: 'withdrawn' },
                    { label: 'Expired', value: 'expired' },
                    { label: 'Rejected', value: 'rejected' },
                    { label: 'Archived', value: 'archived' },
                  ],
                  label: 'Status',
                  defaultValue: 'draft',
                  required: true,
                  index: true,
                  access: { update: fieldWriteAdmin },
                  admin: { width: '50%' },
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
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'internalTitle',
              type: 'text',
              access: { read: fieldInternalOnly, update: fieldInternalOnly },
            },
          ],
        },

        // ---------- Step 2: Pricing & Fees ----------
        {
          label: 'Pricing & Fees',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  required: true,
                  index: true,
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'priceType',
                  type: 'select',
                  options: [
                    { label: 'Fixed', value: 'fixed' },
                    { label: 'Negotiable', value: 'negotiable' },
                    { label: 'On Request', value: 'on_request' },
                  ],
                  defaultValue: 'fixed',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pricePeriod',
                  type: 'select',
                  options: [
                    { label: 'Total', value: 'total' },
                    { label: 'Daily', value: 'daily' },
                    { label: 'Weekly', value: 'weekly' },
                    { label: 'Monthly', value: 'monthly' },
                    { label: 'Quarterly', value: 'quarterly' },
                    { label: 'Half Yearly', value: 'half_yearly' },
                    { label: 'Yearly', value: 'yearly' },
                  ],
                  defaultValue: 'total',
                  admin: { width: '50%' },
                },
                {
                  name: 'originalPrice',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'minimumPrice',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'depositAmount',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'serviceCharge',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'maintenanceFee',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'hoaFee',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'commissionAmount',
                  type: 'number',
                  min: 0,
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'commissionType',
              type: 'select',
              options: [
                { label: 'Fixed', value: 'fixed' },
                { label: 'Percent', value: 'percent' },
              ],
              defaultValue: 'fixed',
              access: { read: fieldInternalOnly, update: fieldInternalOnly },
            },
            {
              name: 'currency',
              type: 'select',
              options: [{ label: 'OMR', value: 'OMR' }],
              defaultValue: 'OMR',
              required: true,
              admin: { readOnly: true, description: 'Global currency is configured in Site Settings.' },
              access: { update: fieldAdminOnly },
            },
          ],
        },

        // ---------- Step 3: Location & Map ----------
        {
          label: 'Location & Map',
          fields: [
            {
              name: 'location',
              type: 'relationship',
              relationTo: 'locations',
              required: true,
              index: true,
            },
            {
              type: 'collapsible',
              label: 'Address',
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'address',
                  type: 'group',
                  label: 'Address',
                  fields: [
                    { name: 'country', type: 'text' },
                    { name: 'governorate', type: 'text' },
                    { name: 'wilayat', type: 'text' },
                    { name: 'city', type: 'text' },
                    { name: 'area', type: 'text' },
                    { name: 'neighborhood', type: 'text' },
                    { name: 'street', type: 'text' },
                    { name: 'buildingName', type: 'text' },
                    { name: 'buildingNumber', type: 'text' },
                    { name: 'floorNumber', type: 'text' },
                    { name: 'unitNumber', type: 'text' },
                    { name: 'postalCode', type: 'text' },
                    { name: 'landmark', type: 'text' },
                    { name: 'addressLine', type: 'text', localized: true },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  min: -90,
                  max: 90,
                  admin: { width: '50%' },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  min: -180,
                  max: 180,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'mapZoom',
                  type: 'number',
                  min: 0,
                  max: 22,
                  admin: { width: '50%' },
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
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'locationPicker',
              type: 'ui',
              admin: {
                components: {
                  Field: {
                    path: '@/components/admin/PropertyLocationPicker#PropertyLocationPicker',
                  },
                },
              },
            },
          ],
        },

        // ---------- Step 4: Areas ----------
        {
          label: 'Areas',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'area', type: 'number', min: 0, index: true, admin: { width: '50%' } },
                { name: 'builtUpArea', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'carpetArea', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'saleableArea', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'plotArea', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'balconyArea', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'terraceArea', type: 'number', min: 0, admin: { width: '50%' } },
                {
                  name: 'areaUnit',
                  type: 'select',
                  options: [
                    { label: 'sqm', value: 'sqm' },
                    { label: 'sqft', value: 'sqft' },
                  ],
                  defaultValue: 'sqm',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Step 5: Rooms & Layout ----------
        {
          label: 'Rooms & Layout',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', min: 0, index: true, admin: { width: '50%' } },
                { name: 'masterBedrooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bathrooms', type: 'number', min: 0, index: true, admin: { width: '50%' } },
                { name: 'guestBathrooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'livingRooms', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'diningRooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'kitchens', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'maidRooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'maidBathrooms', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'studyRooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'storageRooms', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'laundryRooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'parkingSpaces', type: 'number', min: 0 },
            {
              type: 'collapsible',
              label: 'Commercial',
              admin: { initCollapsed: true, condition: (data) => data?.category === 'commercial' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'officeRooms',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                    {
                      name: 'retailArea',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'warehouseArea',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                    {
                      name: 'showroomArea',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'loadingBays',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                    {
                      name: 'ceilingHeight',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'commercial', width: '50%' },
                    },
                  ],
                },
                {
                  name: 'powerCapacity',
                  type: 'number',
                  min: 0,
                  admin: { condition: (data) => data?.category === 'commercial' },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Land',
              admin: { initCollapsed: true, condition: (data) => data?.category === 'land' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'plotNumber',
                      type: 'text',
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                    {
                      name: 'landUse',
                      type: 'select',
                      options: [
                        { label: 'Residential', value: 'residential' },
                        { label: 'Commercial', value: 'commercial' },
                        { label: 'Industrial', value: 'industrial' },
                        { label: 'Agricultural', value: 'agricultural' },
                        { label: 'Mixed Use', value: 'mixed_use' },
                      ],
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'zoning',
                      type: 'text',
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                    {
                      name: 'frontage',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'depth',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                    {
                      name: 'roadWidth',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'numberOfRoads',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                    {
                      name: 'cornerPlot',
                      type: 'checkbox',
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'buildableArea',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                    {
                      name: 'far',
                      type: 'number',
                      min: 0,
                      admin: { condition: (data) => data?.category === 'land', width: '50%' },
                    },
                  ],
                },
                {
                  name: 'allowedFloors',
                  type: 'number',
                  min: 0,
                  admin: { condition: (data) => data?.category === 'land' },
                },
              ],
            },
          ],
        },

        // ---------- Step 6: Building & Construction ----------
        {
          label: 'Building & Construction',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'numberOfFloors', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'numberOfUnits', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'numberOfParkingSpaces', type: 'number', min: 0, admin: { width: '50%' } },
                {
                  name: 'buildingCondition',
                  type: 'select',
                  options: [
                    { label: 'Excellent', value: 'excellent' },
                    { label: 'Good', value: 'good' },
                    { label: 'Fair', value: 'fair' },
                    { label: 'Poor', value: 'poor' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'elevatorCount', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'yearBuilt', type: 'number', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'yearRenovated', type: 'number', admin: { width: '50%' } },
                {
                  name: 'constructionStatus',
                  type: 'select',
                  options: [
                    { label: 'Ready', value: 'ready' },
                    { label: 'Under Construction', value: 'under_construction' },
                    { label: 'Off Plan', value: 'off_plan' },
                    { label: 'Renovation', value: 'renovation' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'constructionQuality',
                  type: 'select',
                  options: [
                    { label: 'Standard', value: 'standard' },
                    { label: 'High', value: 'high' },
                    { label: 'Luxury', value: 'luxury' },
                  ],
                  admin: { width: '50%' },
                },
                { name: 'architect', type: 'text', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'furnishing',
                  type: 'select',
                  options: [
                    { label: 'Unfurnished', value: 'unfurnished' },
                    { label: 'Semi Furnished', value: 'semi_furnished' },
                    { label: 'Fully Furnished', value: 'fully_furnished' },
                  ],
                  admin: { width: '50%' },
                },
                { name: 'furnishingDescription', type: 'textarea', localized: true, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'floorNumberLevel', type: 'number', admin: { width: '50%' } },
                { name: 'totalFloors', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'tower', type: 'text', admin: { width: '50%' } },
                { name: 'buildingBlock', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'floorPlanAvailable', type: 'checkbox' },
            {
              type: 'row',
              fields: [
                {
                  name: 'orientation',
                  type: 'select',
                  options: [
                    { label: 'North', value: 'north' },
                    { label: 'South', value: 'south' },
                    { label: 'East', value: 'east' },
                    { label: 'West', value: 'west' },
                    { label: 'North East', value: 'north_east' },
                    { label: 'North West', value: 'north_west' },
                    { label: 'South East', value: 'south_east' },
                    { label: 'South West', value: 'south_west' },
                  ],
                  admin: { width: '50%' },
                },
                {
                  name: 'viewType',
                  type: 'select',
                  hasMany: true,
                  options: [
                    { label: 'Sea', value: 'sea' },
                    { label: 'Mountain', value: 'mountain' },
                    { label: 'Garden', value: 'garden' },
                    { label: 'Pool', value: 'pool' },
                    { label: 'City', value: 'city' },
                    { label: 'Street', value: 'street' },
                    { label: 'Community', value: 'community' },
                    { label: 'Park', value: 'park' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Step 7: Features & Amenities ----------
        {
          label: 'Features & Amenities',
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              relationTo: 'amenities',
              hasMany: true,
            },
            {
              name: 'features',
              type: 'relationship',
              relationTo: 'features',
              hasMany: true,
            },
            {
              type: 'collapsible',
              label: 'Utilities',
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'utilities',
                  type: 'array',
                  label: 'Utilities',
                  fields: [
                    {
                      name: 'utility',
                      type: 'relationship',
                      relationTo: 'utilities',
                      required: true,
                    },
                    {
                      name: 'availability',
                      type: 'select',
                      options: [
                        { label: 'Available', value: 'available' },
                        { label: 'Not Available', value: 'not_available' },
                        { label: 'Unknown', value: 'unknown' },
                      ],
                      defaultValue: 'unknown',
                    },
                    { name: 'details', type: 'text' },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Step 8: Availability & Status ----------
        {
          label: 'Availability & Status',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'availabilityStatus',
                  type: 'select',
                  options: [
                    { label: 'Vacant', value: 'vacant' },
                    { label: 'Occupied', value: 'occupied' },
                    { label: 'Available Soon', value: 'available_soon' },
                    { label: 'Under Offer', value: 'under_offer' },
                    { label: 'Reserved', value: 'reserved' },
                  ],
                  defaultValue: 'vacant',
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'publicationStatus',
                  type: 'select',
                  options: [
                    { label: 'Draft', value: 'draft' },
                    { label: 'Pending Review', value: 'pending_review' },
                    { label: 'Approved', value: 'approved' },
                    { label: 'Published', value: 'published' },
                    { label: 'Paused', value: 'paused' },
                    { label: 'Archived', value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  index: true,
                  access: { update: fieldWriteAdmin },
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'verificationStatus',
                  type: 'select',
                  options: [
                    { label: 'Unverified', value: 'unverified' },
                    { label: 'Verified', value: 'verified' },
                    { label: 'Rejected', value: 'rejected' },
                  ],
                  defaultValue: 'unverified',
                  index: true,
                  access: { update: fieldWriteAdmin },
                  admin: { width: '50%' },
                },
                {
                  name: 'occupancyStatus',
                  type: 'select',
                  options: [
                    { label: 'Vacant', value: 'vacant' },
                    { label: 'Occupied', value: 'occupied' },
                    { label: 'Available Soon', value: 'available_soon' },
                    { label: 'Under Offer', value: 'under_offer' },
                    { label: 'Reserved', value: 'reserved' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'availableFrom', type: 'date', admin: { width: '50%' } },
                { name: 'availableTo', type: 'date', admin: { width: '50%' } },
              ],
            },
            {
              name: 'tenantStatus',
              type: 'select',
              options: [
                { label: 'None', value: 'none' },
                { label: 'Active', value: 'active' },
                { label: 'Notice Period', value: 'notice_period' },
              ],
              defaultValue: 'none',
            },
          ],
        },

        // ---------- Step 9: Media & Documents ----------
        {
          label: 'Media & Documents',
          fields: [
            {
              name: 'propertyMedia',
              type: 'array',
              label: 'Media',
              fields: [
                {
                  name: 'media',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                },
                {
                  name: 'mediaType',
                  type: 'select',
                  options: [
                    { label: 'Image', value: 'image' },
                    { label: 'Video', value: 'video' },
                    { label: 'Virtual Tour', value: 'virtual_tour' },
                    { label: 'Floor Plan', value: 'floor_plan' },
                    { label: 'Document', value: 'document' },
                    { label: 'Brochure', value: 'brochure' },
                  ],
                  defaultValue: 'image',
                  required: true,
                },
                { name: 'isPrimary', type: 'checkbox', defaultValue: false },
                { name: 'sortOrder', type: 'number', defaultValue: 0 },
                { name: 'caption', type: 'text', localized: true },
                { name: 'altText', type: 'text' },
              ],
            },
            {
              name: 'videos',
              type: 'array',
              label: 'Videos',
              fields: [
                { name: 'videoUrl', type: 'text', required: true },
                {
                  name: 'provider',
                  type: 'select',
                  options: [
                    { label: 'YouTube', value: 'youtube' },
                    { label: 'Vimeo', value: 'vimeo' },
                    { label: 'Self Hosted', value: 'self_hosted' },
                  ],
                  defaultValue: 'youtube',
                },
                { name: 'thumbnail', type: 'upload', relationTo: 'media' },
                { name: 'duration', type: 'text' },
                { name: 'caption', type: 'text' },
              ],
            },
            {
              name: 'virtualTours',
              type: 'array',
              label: 'Virtual Tours',
              fields: [
                { name: 'tourUrl', type: 'text', required: true },
                { name: 'provider', type: 'text' },
                { name: 'thumbnail', type: 'upload', relationTo: 'media' },
              ],
            },
            {
              name: 'floorPlans',
              type: 'array',
              label: 'Floor Plans',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'file', type: 'upload', relationTo: 'media', required: true },
                { name: 'floor', type: 'text' },
                { name: 'area', type: 'number', min: 0 },
                { name: 'bedrooms', type: 'number', min: 0 },
                { name: 'bathrooms', type: 'number', min: 0 },
                { name: 'sortOrder', type: 'number', defaultValue: 0 },
              ],
            },
            {
              name: 'mediaLegacy',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: { description: 'Legacy media field — prefer propertyMedia. Kept for migration.' },
            },
            {
              name: 'propertyDocuments',
              type: 'array',
              label: 'Documents',
              fields: [
                {
                  name: 'documentType',
                  type: 'relationship',
                  relationTo: 'document-types',
                  required: true,
                },
                {
                  name: 'accessLevel',
                  type: 'select',
                  options: [
                    { label: 'Public', value: 'public' },
                    { label: 'Customer', value: 'customer' },
                    { label: 'Agent', value: 'agent' },
                    { label: 'Manager', value: 'manager' },
                    { label: 'Admin', value: 'admin' },
                    { label: 'Super Admin', value: 'super_admin' },
                  ],
                  defaultValue: 'admin',
                },
                { name: 'file', type: 'upload', relationTo: 'media', required: true },
                { name: 'required', type: 'checkbox', defaultValue: false },
              ],
            },
          ],
        },

        // ---------- Step 10: Agent / Project / Owner ----------
        {
          label: 'Agent / Owner',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'project', type: 'relationship', relationTo: 'projects', index: true, admin: { width: '50%' } },
                { name: 'developer', type: 'relationship', relationTo: 'developers', index: true, admin: { width: '50%' } },
              ],
            },
            {
              name: 'agentAssignments',
              type: 'array',
              label: 'Agent Assignments',
              fields: [
                {
                  name: 'agent',
                  type: 'relationship',
                  relationTo: 'users',
                  required: true,
                  filterOptions: { role: { equals: 'agent' } },
                },
                {
                  name: 'assignmentType',
                  type: 'select',
                  options: [
                    { label: 'Primary', value: 'primary' },
                    { label: 'Secondary', value: 'secondary' },
                  ],
                  defaultValue: 'primary',
                },
                {
                  name: 'assignedBy',
                  type: 'relationship',
                  relationTo: 'users',
                  access: { update: fieldAdminOnly },
                },
                {
                  name: 'assignedAt',
                  type: 'date',
                  access: { update: fieldAdminOnly },
                },
                { name: 'isPrimary', type: 'checkbox', defaultValue: true },
              ],
              hooks: {
                beforeChange: [
                  ({ value }) => {
                    if (Array.isArray(value)) {
                      let seenPrimary = false
                      return value.map((row: any) => {
                        const isPrimary = row.assignmentType === 'primary' || row.isPrimary
                        if (isPrimary && !seenPrimary) {
                          seenPrimary = true
                          return { ...row, isPrimary: true }
                        }
                        return { ...row, isPrimary: false }
                      })
                    }
                    return value
                  },
                ],
              },
            },
            {
              name: 'assignedAgent',
              type: 'relationship',
              relationTo: 'users',
              index: true,
              filterOptions: { role: { equals: 'agent' } },
              admin: { description: 'Primary agent (synced from agentAssignments).' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'ownerId',
                  type: 'text',
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                  admin: { width: '50%' },
                },
                {
                  name: 'ownerType',
                  type: 'select',
                  options: [
                    { label: 'Individual', value: 'individual' },
                    { label: 'Company', value: 'company' },
                    { label: 'Developer', value: 'developer' },
                  ],
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Legal',
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'titleDeedReference',
                      type: 'text',
                      access: { read: fieldInternalOnly, update: fieldInternalOnly },
                      admin: { width: '50%' },
                    },
                    {
                      name: 'municipalityReference',
                      type: 'text',
                      access: { read: fieldInternalOnly, update: fieldInternalOnly },
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'propertyRegistrationNumber',
                      type: 'text',
                      access: { read: fieldInternalOnly, update: fieldInternalOnly },
                      admin: { width: '50%' },
                    },
                    {
                      name: 'ownerReference',
                      type: 'text',
                      access: { read: fieldInternalOnly, update: fieldInternalOnly },
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  name: 'legalStatus',
                  type: 'select',
                  options: [
                    { label: 'Clear', value: 'clear' },
                    { label: 'Disputed', value: 'disputed' },
                    { label: 'Pending', value: 'pending' },
                  ],
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                },
              ],
            },
          ],
        },

        // ---------- Step 11: Internal / Admin ----------
        {
          label: 'Internal / Admin',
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
              name: 'propertyCondition',
              type: 'select',
              options: [
                { label: 'New', value: 'new' },
                { label: 'Excellent', value: 'excellent' },
                { label: 'Good', value: 'good' },
                { label: 'Needs Renovation', value: 'needs_renovation' },
                { label: 'Under Renovation', value: 'under_renovation' },
              ],
            },
            {
              name: 'ownershipType',
              type: 'select',
              options: [
                { label: 'Individual', value: 'individual' },
                { label: 'Company', value: 'company' },
                { label: 'Developer', value: 'developer' },
              ],
              access: { read: fieldInternalOnly, update: fieldInternalOnly },
            },
            {
              name: 'statusHistory',
              type: 'array',
              label: 'Status History',
              admin: { readOnly: true },
              access: { update: fieldAdminOnly },
              fields: [
                { name: 'from', type: 'text' },
                { name: 'to', type: 'text' },
                { name: 'changedBy', type: 'relationship', relationTo: 'users' },
                { name: 'changedAt', type: 'date' },
                { name: 'reason', type: 'text' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'featured', type: 'checkbox', defaultValue: false, index: true, admin: { width: '50%' } },
                { name: 'featuredUntil', type: 'date', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'publishedAt', type: 'date', admin: { readOnly: true, width: '50%' } },
                { name: 'expiresAt', type: 'date', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'verifiedAt',
                  type: 'date',
                  access: { update: fieldWriteAdmin },
                  admin: { width: '50%' },
                },
                {
                  name: 'customFieldValues',
                  type: 'json',
                  label: 'Custom Field Values',
                  admin: {
                    description:
                      'Keyed by PropertyCustomFields.key (e.g. { "ceiling_height": 4.5 }).',
                    width: '50%',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'internalNotes',
                  type: 'textarea',
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                  admin: { width: '50%' },
                },
                {
                  name: 'rejectionReason',
                  type: 'textarea',
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeValidate: [generatePropertySlug, enforceStatusTransition],
    beforeChange: [setPropertyReferenceAndDates, syncPrimaryAgent],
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
