import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { PayloadAiPluginLexicalEditorFeature } from '@ai-stack/payloadcms'
import {
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldAdminOnly,
  fieldWriteAdmin,
  isAdminOrAgent,
} from '@/access'
import { redactCustomFieldValues, validatePropertyCustomFieldValues } from '@/hooks/customField.hooks'
import { generatePropertySlug, setPropertyReferenceAndDates, enforceStatusTransition, syncPrimaryAgent, applyPropertyDefaults } from '@/hooks/property.hooks'
import { syncPropertyToQdrant } from '@/hooks/qdrant.hooks'
import { notifySavedSearchMatches } from '@/hooks/savedSearchAlerts'
import { writeAudit } from '@/lib/audit'
import { coerceRichText } from '@/lib/richtext'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { collections as labels } from '@/i18n'
import {
  imageOnlyFilterOptions,
  validateImageOnly,
  imageOrPdfFilterOptions,
  validateImageOrPdf,
} from '@/lib/uploadConstraints'

export const Properties: CollectionConfig = {
  slug: 'properties',
  labels: { singular: { en: labels["properties"].labels.singular.en, ar: labels["properties"].labels.singular.ar }, plural: { en: labels["properties"].labels.plural.en, ar: labels["properties"].labels.plural.ar } },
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
      if (!user) return { status: { equals: 'published' }, visibility: { equals: 'public' } }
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

        // ─── Tab 1: Property Listing ───────────────────────────────────
        {
          label: labels['properties'].tabs.propertyListing,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  label: labels['properties'].fields['title'],
                  required: true,
                  localized: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['title'],
                  },
                },
                {
                  name: 'shortTitle',
                  type: 'text',
                  label: labels['properties'].fields['shortTitle'],
                  localized: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['shortTitle'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'slug',
                  type: 'text',
                  label: labels['properties'].fields['slug'],
                  required: true,
                  unique: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['slug'],
                  },
                },
                {
                  name: 'externalReference',
                  type: 'text',
                  label: labels['properties'].fields['externalReference'],
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['externalReference'],
                  },
                },
              ],
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              label: labels['properties'].fields['shortDescription'],
              localized: true,
              admin: {
                description: labels['properties'].descriptions['shortDescription'],
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: labels['properties'].fields['description'],
              localized: true,
              hooks: {
                beforeChange: [
                  ({ value }) => coerceRichText(value),
                ],
              },
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  PayloadAiPluginLexicalEditorFeature(),
                ],
              }),
              admin: {
                description: labels['properties'].descriptions['description'],
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'purpose',
                  type: 'select',
                  label: labels['properties'].fields['purpose'],
                  options: [
                    { label: labels['properties'].options['purpose']['sale'], value: 'sale' },
                    { label: labels['properties'].options['purpose']['rent'], value: 'rent' },
                    { label: labels['properties'].options['purpose']['lease'], value: 'lease' },
                  ],
                  defaultValue: 'sale',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['purpose'],
                  },
                },
                {
                  name: 'category',
                  type: 'select',
                  label: labels['properties'].fields['category'],
                  options: [
                    { label: labels['properties'].options['category']['residential'], value: 'residential' },
                    { label: labels['properties'].options['category']['commercial'], value: 'commercial' },
                    { label: labels['properties'].options['category']['land'], value: 'land' },
                  ],
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['category'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'propertyType',
                  type: 'relationship',
                  label: labels['properties'].fields['propertyType'],
                  relationTo: 'property-types',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['propertyType'],
                  },
                },
                {
                  name: 'propertySubtype',
                  type: 'relationship',
                  label: labels['properties'].fields['propertySubtype'],
                  relationTo: 'property-subtypes',
                  index: true,
                  filterOptions: ({ data }) =>
                    data?.propertyType ? { parentType: { equals: data.propertyType } } : true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['propertySubtype'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'listingCategory',
                  type: 'select',
                  label: labels['properties'].fields['listingCategory'],
                  options: [
                    { label: labels['properties'].options['listingCategory']['standard'], value: 'standard' },
                    { label: labels['properties'].options['listingCategory']['featured'], value: 'featured' },
                    { label: labels['properties'].options['listingCategory']['premium'], value: 'premium' },
                    { label: labels['properties'].options['listingCategory']['new_launch'], value: 'new_launch' },
                  ],
                  defaultValue: 'standard',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['listingCategory'],
                  },
                },
                {
                  name: 'listingSource',
                  type: 'select',
                  label: labels['properties'].fields['listingSource'],
                  options: [
                    { label: labels['properties'].options['listingSource']['website'], value: 'website' },
                    { label: labels['properties'].options['listingSource']['agent'], value: 'agent' },
                    { label: labels['properties'].options['listingSource']['import'], value: 'import' },
                    { label: labels['properties'].options['listingSource']['portal'], value: 'portal' },
                  ],
                  defaultValue: 'website',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['listingSource'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  label: labels['properties'].fields['status'],
                  options: [
                    { label: labels['properties'].options['status']['draft'], value: 'draft' },
                    { label: labels['properties'].options['status']['pending_review'], value: 'pending_review' },
                    { label: labels['properties'].options['status']['approved'], value: 'approved' },
                    { label: labels['properties'].options['status']['published'], value: 'published' },
                    { label: labels['properties'].options['status']['reserved'], value: 'reserved' },
                    { label: labels['properties'].options['status']['sold'], value: 'sold' },
                    { label: labels['properties'].options['status']['rented'], value: 'rented' },
                    { label: labels['properties'].options['status']['leased'], value: 'leased' },
                    { label: labels['properties'].options['status']['withdrawn'], value: 'withdrawn' },
                    { label: labels['properties'].options['status']['expired'], value: 'expired' },
                    { label: labels['properties'].options['status']['rejected'], value: 'rejected' },
                    { label: labels['properties'].options['status']['archived'], value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  required: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['status'],
                  },
                },
                {
                  name: 'visibility',
                  type: 'select',
                  label: labels['properties'].fields['visibility'],
                  options: [
                    { label: labels['properties'].options['visibility']['public'], value: 'public' },
                    { label: labels['properties'].options['visibility']['private'], value: 'private' },
                  ],
                  defaultValue: 'public',
                  required: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['visibility'],
                  },
                },
              ],
            },
            {
              name: 'internalTitle',
              type: 'text',
              label: labels['properties'].fields['internalTitle'],
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                description: labels['properties'].descriptions['internalTitle'],
              },
            },
          ],
        },

        // ─── Tab 2: Price & Costs ──────────────────────────────────────
        {
          label: labels['properties'].tabs.priceCosts,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  label: labels['properties'].fields['price'],
                  required: true,
                  index: true,
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['price'],
                  },
                },
                {
                  name: 'priceType',
                  type: 'select',
                  label: labels['properties'].fields['priceType'],
                  options: [
                    { label: labels['properties'].options['priceType']['fixed'], value: 'fixed' },
                    { label: labels['properties'].options['priceType']['negotiable'], value: 'negotiable' },
                    { label: labels['properties'].options['priceType']['on_request'], value: 'on_request' },
                  ],
                  defaultValue: 'fixed',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['priceType'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pricePeriod',
                  type: 'select',
                  label: labels['properties'].fields['pricePeriod'],
                  options: [
                    { label: labels['properties'].options['pricePeriod']['total'], value: 'total' },
                    { label: labels['properties'].options['pricePeriod']['daily'], value: 'daily' },
                    { label: labels['properties'].options['pricePeriod']['weekly'], value: 'weekly' },
                    { label: labels['properties'].options['pricePeriod']['monthly'], value: 'monthly' },
                    { label: labels['properties'].options['pricePeriod']['quarterly'], value: 'quarterly' },
                    { label: labels['properties'].options['pricePeriod']['half_yearly'], value: 'half_yearly' },
                    { label: labels['properties'].options['pricePeriod']['yearly'], value: 'yearly' },
                  ],
                  defaultValue: 'total',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['pricePeriod'],
                  },
                },
                {
                  name: 'originalPrice',
                  type: 'number',
                  label: labels['properties'].fields['originalPrice'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['originalPrice'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'minimumPrice',
                  type: 'number',
                  label: labels['properties'].fields['minimumPrice'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['minimumPrice'],
                  },
                },
                {
                  name: 'depositAmount',
                  type: 'number',
                  label: labels['properties'].fields['depositAmount'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['depositAmount'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'serviceCharge',
                  type: 'number',
                  label: labels['properties'].fields['serviceCharge'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['serviceCharge'],
                  },
                },
                {
                  name: 'maintenanceFee',
                  type: 'number',
                  label: labels['properties'].fields['maintenanceFee'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['maintenanceFee'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'hoaFee',
                  type: 'number',
                  label: labels['properties'].fields['hoaFee'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['hoaFee'],
                  },
                },
                {
                  name: 'commissionAmount',
                  type: 'number',
                  label: labels['properties'].fields['commissionAmount'],
                  min: 0,
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['commissionAmount'],
                  },
                },
              ],
            },
            {
              name: 'commissionType',
              type: 'select',
              label: labels['properties'].fields['commissionType'],
              options: [
                { label: labels['properties'].options['commissionType']['fixed'], value: 'fixed' },
                { label: labels['properties'].options['commissionType']['percent'], value: 'percent' },
              ],
              defaultValue: 'fixed',
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                width: '50%',
                description: labels['properties'].descriptions['commissionType'],
              },
            },
          ],
        },

        // ─── Tab 3: Location & Address ─────────────────────────────────
        {
          label: labels['properties'].tabs.locationAddress,
          fields: [
            {
              name: 'location',
              type: 'relationship',
              label: labels['properties'].fields['location'],
              relationTo: 'locations',
              required: true,
              index: true,
              admin: {
                description: labels['properties'].descriptions['location'],
              },
            },
            {
              type: 'collapsible',
              label: labels['properties'].tabs.fullAddressDetails,
              admin: { initCollapsed: false },
              fields: [
                {
                  name: 'address',
                  type: 'group',
                  label: labels['properties'].fields['address'],
                  fields: [
                    { name: 'country', type: 'text', label: labels['properties'].fields['address.country'], admin: { description: labels['properties'].descriptions['address.country'] } },
                    { name: 'governorate', type: 'text', label: labels['properties'].fields['address.governorate'], admin: { description: labels['properties'].descriptions['address.governorate'] } },
                    { name: 'wilayat', type: 'text', label: labels['properties'].fields['address.wilayat'], admin: { description: labels['properties'].descriptions['address.wilayat'] } },
                    { name: 'city', type: 'text', label: labels['properties'].fields['address.city'], admin: { description: labels['properties'].descriptions['address.city'] } },
                    { name: 'area', type: 'text', label: labels['properties'].fields['address.area'], admin: { description: labels['properties'].descriptions['address.area'] } },
                    { name: 'neighborhood', type: 'text', label: labels['properties'].fields['address.neighborhood'], admin: { description: labels['properties'].descriptions['address.neighborhood'] } },
                    { name: 'street', type: 'text', label: labels['properties'].fields['address.street'], admin: { description: labels['properties'].descriptions['address.street'] } },
                    { name: 'buildingName', type: 'text', label: labels['properties'].fields['address.buildingName'], admin: { description: labels['properties'].descriptions['address.buildingName'] } },
                    { name: 'buildingNumber', type: 'text', label: labels['properties'].fields['address.buildingNumber'], admin: { description: labels['properties'].descriptions['address.buildingNumber'] } },
                    { name: 'floorNumber', type: 'text', label: labels['properties'].fields['address.floorNumber'], admin: { description: labels['properties'].descriptions['address.floorNumber'] } },
                    { name: 'unitNumber', type: 'text', label: labels['properties'].fields['address.unitNumber'], admin: { description: labels['properties'].descriptions['address.unitNumber'] } },
                    { name: 'postalCode', type: 'text', label: labels['properties'].fields['address.postalCode'], admin: { description: labels['properties'].descriptions['address.postalCode'] } },
                    { name: 'landmark', type: 'text', label: labels['properties'].fields['address.landmark'], localized: true, admin: { description: labels['properties'].descriptions['address.landmark'] } },
                    { name: 'addressLine', type: 'text', label: labels['properties'].fields['address.addressLine'], localized: true, admin: { description: labels['properties'].descriptions['address.addressLine'] } },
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
                  label: labels['properties'].fields['latitude'],
                  min: -90,
                  max: 90,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['latitude'],
                  },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  label: labels['properties'].fields['longitude'],
                  min: -180,
                  max: 180,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['longitude'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'mapZoom',
                  type: 'number',
                  label: labels['properties'].fields['mapZoom'],
                  min: 0,
                  max: 22,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['mapZoom'],
                  },
                },
                {
                  name: 'locationPrecision',
                  type: 'select',
                  label: labels['properties'].fields['locationPrecision'],
                  options: [
                    { label: labels['properties'].options['locationPrecision']['exact'], value: 'exact' },
                    { label: labels['properties'].options['locationPrecision']['approximate'], value: 'approximate' },
                    { label: labels['properties'].options['locationPrecision']['hidden'], value: 'hidden' },
                  ],
                  defaultValue: 'exact',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['locationPrecision'],
                  },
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

        // ─── Tab 4: Property Size ──────────────────────────────────────
        {
          label: labels['properties'].tabs.propertySize,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'area',
                  type: 'number',
                  label: labels['properties'].fields['area'],
                  min: 0,
                  index: true,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['area'],
                  },
                },
                {
                  name: 'builtUpArea',
                  type: 'number',
                  label: labels['properties'].fields['builtUpArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['builtUpArea'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'carpetArea',
                  type: 'number',
                  label: labels['properties'].fields['carpetArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['carpetArea'],
                  },
                },
                {
                  name: 'saleableArea',
                  type: 'number',
                  label: labels['properties'].fields['saleableArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['saleableArea'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'plotArea',
                  type: 'number',
                  label: labels['properties'].fields['plotArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['plotArea'],
                  },
                },
                {
                  name: 'balconyArea',
                  type: 'number',
                  label: labels['properties'].fields['balconyArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['balconyArea'],
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'terraceArea',
                  type: 'number',
                  label: labels['properties'].fields['terraceArea'],
                  min: 0,
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['terraceArea'],
                  },
                },
                {
                  name: 'areaUnit',
                  type: 'select',
                  label: labels['properties'].fields['areaUnit'],
                  options: [
                    { label: labels['properties'].options['areaUnit']['sqm'], value: 'sqm' },
                    { label: labels['properties'].options['areaUnit']['sqft'], value: 'sqft' },
                  ],
                  defaultValue: 'sqm',
                  admin: {
                    width: '50%',
                    description: labels['properties'].descriptions['areaUnit'],
                  },
                },
              ],
            },
          ],
        },

        // ─── Tab 5: Rooms & Spaces ─────────────────────────────────────
        {
          label: labels['properties'].tabs.roomsSpaces,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', label: labels['properties'].fields['bedrooms'], min: 0, index: true, admin: { width: '50%', description: labels['properties'].descriptions['bedrooms'] } },
                { name: 'masterBedrooms', type: 'number', label: labels['properties'].fields['masterBedrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['masterBedrooms'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bathrooms', type: 'number', label: labels['properties'].fields['bathrooms'], min: 0, index: true, admin: { width: '50%', description: labels['properties'].descriptions['bathrooms'] } },
                { name: 'guestBathrooms', type: 'number', label: labels['properties'].fields['guestBathrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['guestBathrooms'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'livingRooms', type: 'number', label: labels['properties'].fields['livingRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['livingRooms'] } },
                { name: 'diningRooms', type: 'number', label: labels['properties'].fields['diningRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['diningRooms'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'kitchens', type: 'number', label: labels['properties'].fields['kitchens'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['kitchens'] } },
                { name: 'maidRooms', type: 'number', label: labels['properties'].fields['maidRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['maidRooms'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'maidBathrooms', type: 'number', label: labels['properties'].fields['maidBathrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['maidBathrooms'] } },
                { name: 'studyRooms', type: 'number', label: labels['properties'].fields['studyRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['studyRooms'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'storageRooms', type: 'number', label: labels['properties'].fields['storageRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['storageRooms'] } },
                { name: 'laundryRooms', type: 'number', label: labels['properties'].fields['laundryRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['laundryRooms'] } },
              ],
            },
            {
              name: 'parkingSpaces',
              type: 'number',
              label: labels['properties'].fields['parkingSpaces'],
              min: 0,
              admin: { description: labels['properties'].descriptions['parkingSpaces'] },
            },
            {
              type: 'collapsible',
              label: labels['properties'].tabs.commercialSpaces,
              admin: { initCollapsed: true, condition: (data) => data?.category === 'commercial' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'officeRooms', type: 'number', label: labels['properties'].fields['officeRooms'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['officeRooms'] } },
                    { name: 'retailArea', type: 'number', label: labels['properties'].fields['retailArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['retailArea'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'warehouseArea', type: 'number', label: labels['properties'].fields['warehouseArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['warehouseArea'] } },
                    { name: 'showroomArea', type: 'number', label: labels['properties'].fields['showroomArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['showroomArea'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'loadingBays', type: 'number', label: labels['properties'].fields['loadingBays'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['loadingBays'] } },
                    { name: 'ceilingHeight', type: 'number', label: labels['properties'].fields['ceilingHeight'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['ceilingHeight'] } },
                  ],
                },
                { name: 'powerCapacity', type: 'number', label: labels['properties'].fields['powerCapacity'], min: 0, admin: { condition: (data) => data?.category === 'commercial', description: labels['properties'].descriptions['powerCapacity'] } },
              ],
            },
            {
              type: 'collapsible',
              label: labels['properties'].tabs.landDetails,
              admin: { initCollapsed: true, condition: (data) => data?.category === 'land' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'plotNumber', type: 'text', label: labels['properties'].fields['plotNumber'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['plotNumber'] } },
                    {
                      name: 'landUse',
                      type: 'select',
                      label: labels['properties'].fields['landUse'],
                      options: [
                        { label: labels['properties'].options['landUse']['residential'], value: 'residential' },
                        { label: labels['properties'].options['landUse']['commercial'], value: 'commercial' },
                        { label: labels['properties'].options['landUse']['industrial'], value: 'industrial' },
                        { label: labels['properties'].options['landUse']['agricultural'], value: 'agricultural' },
                        { label: labels['properties'].options['landUse']['mixed_use'], value: 'mixed_use' },
                      ],
                      admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['landUse'] },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'zoning', type: 'text', label: labels['properties'].fields['zoning'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['zoning'] } },
                    { name: 'frontage', type: 'number', label: labels['properties'].fields['frontage'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['frontage'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'depth', type: 'number', label: labels['properties'].fields['depth'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['depth'] } },
                    { name: 'roadWidth', type: 'number', label: labels['properties'].fields['roadWidth'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['roadWidth'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'numberOfRoads', type: 'number', label: labels['properties'].fields['numberOfRoads'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['numberOfRoads'] } },
                    { name: 'cornerPlot', type: 'checkbox', label: labels['properties'].fields['cornerPlot'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['cornerPlot'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'buildableArea', type: 'number', label: labels['properties'].fields['buildableArea'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['buildableArea'] } },
                    { name: 'far', type: 'number', label: labels['properties'].fields['far'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['far'] } },
                  ],
                },
                { name: 'allowedFloors', type: 'number', label: labels['properties'].fields['allowedFloors'], min: 0, admin: { condition: (data) => data?.category === 'land', description: labels['properties'].descriptions['allowedFloors'] } },
              ],
            },
          ],
        },

        // ─── Tab 6: Building Details ───────────────────────────────────
        {
          label: labels['properties'].tabs.buildingDetails,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'numberOfFloors', type: 'number', label: labels['properties'].fields['numberOfFloors'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfFloors'] } },
                { name: 'numberOfUnits', type: 'number', label: labels['properties'].fields['numberOfUnits'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfUnits'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'numberOfParkingSpaces', type: 'number', label: labels['properties'].fields['numberOfParkingSpaces'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfParkingSpaces'] } },
                {
                  name: 'buildingCondition',
                  type: 'select',
                  label: labels['properties'].fields['buildingCondition'],
                  options: [
                    { label: labels['properties'].options['buildingCondition']['excellent'], value: 'excellent' },
                    { label: labels['properties'].options['buildingCondition']['good'], value: 'good' },
                    { label: labels['properties'].options['buildingCondition']['fair'], value: 'fair' },
                    { label: labels['properties'].options['buildingCondition']['poor'], value: 'poor' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['buildingCondition'] },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'elevatorCount', type: 'number', label: labels['properties'].fields['elevatorCount'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['elevatorCount'] } },
                { name: 'yearBuilt', type: 'number', label: labels['properties'].fields['yearBuilt'], admin: { width: '50%', description: labels['properties'].descriptions['yearBuilt'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'yearRenovated', type: 'number', label: labels['properties'].fields['yearRenovated'], admin: { width: '50%', description: labels['properties'].descriptions['yearRenovated'] } },
                {
                  name: 'constructionStatus',
                  type: 'select',
                  label: labels['properties'].fields['constructionStatus'],
                  options: [
                    { label: labels['properties'].options['constructionStatus']['ready'], value: 'ready' },
                    { label: labels['properties'].options['constructionStatus']['under_construction'], value: 'under_construction' },
                    { label: labels['properties'].options['constructionStatus']['off_plan'], value: 'off_plan' },
                    { label: labels['properties'].options['constructionStatus']['renovation'], value: 'renovation' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['constructionStatus'] },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'constructionQuality',
                  type: 'select',
                  label: labels['properties'].fields['constructionQuality'],
                  options: [
                    { label: labels['properties'].options['constructionQuality']['standard'], value: 'standard' },
                    { label: labels['properties'].options['constructionQuality']['high'], value: 'high' },
                    { label: labels['properties'].options['constructionQuality']['luxury'], value: 'luxury' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['constructionQuality'] },
                },
                { name: 'architect', type: 'text', label: labels['properties'].fields['architect'], admin: { width: '50%', description: labels['properties'].descriptions['architect'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'furnishing',
                  type: 'select',
                  label: labels['properties'].fields['furnishing'],
                  options: [
                    { label: labels['properties'].options['furnishing']['unfurnished'], value: 'unfurnished' },
                    { label: labels['properties'].options['furnishing']['semi_furnished'], value: 'semi_furnished' },
                    { label: labels['properties'].options['furnishing']['fully_furnished'], value: 'fully_furnished' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['furnishing'] },
                },
                { name: 'furnishingDescription', type: 'textarea', label: labels['properties'].fields['furnishingDescription'], localized: true, admin: { width: '50%', description: labels['properties'].descriptions['furnishingDescription'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'floorNumberLevel', type: 'number', label: labels['properties'].fields['floorNumberLevel'], admin: { width: '50%', description: labels['properties'].descriptions['floorNumberLevel'] } },
                { name: 'totalFloors', type: 'number', label: labels['properties'].fields['totalFloors'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['totalFloors'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'tower', type: 'text', label: labels['properties'].fields['tower'], admin: { width: '50%', description: labels['properties'].descriptions['tower'] } },
                { name: 'buildingBlock', type: 'text', label: labels['properties'].fields['buildingBlock'], admin: { width: '50%', description: labels['properties'].descriptions['buildingBlock'] } },
              ],
            },
            {
              name: 'floorPlanAvailable',
              type: 'checkbox',
              label: labels['properties'].fields['floorPlanAvailable'],
              admin: { description: labels['properties'].descriptions['floorPlanAvailable'] },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'orientation',
                  type: 'select',
                  label: labels['properties'].fields['orientation'],
                  options: [
                    { label: labels['properties'].options['orientation']['north'], value: 'north' },
                    { label: labels['properties'].options['orientation']['south'], value: 'south' },
                    { label: labels['properties'].options['orientation']['east'], value: 'east' },
                    { label: labels['properties'].options['orientation']['west'], value: 'west' },
                    { label: labels['properties'].options['orientation']['north_east'], value: 'north_east' },
                    { label: labels['properties'].options['orientation']['north_west'], value: 'north_west' },
                    { label: labels['properties'].options['orientation']['south_east'], value: 'south_east' },
                    { label: labels['properties'].options['orientation']['south_west'], value: 'south_west' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['orientation'] },
                },
                {
                  name: 'viewType',
                  type: 'select',
                  label: labels['properties'].fields['viewType'],
                  hasMany: true,
                  options: [
                    { label: labels['properties'].options['viewType']['sea'], value: 'sea' },
                    { label: labels['properties'].options['viewType']['mountain'], value: 'mountain' },
                    { label: labels['properties'].options['viewType']['garden'], value: 'garden' },
                    { label: labels['properties'].options['viewType']['pool'], value: 'pool' },
                    { label: labels['properties'].options['viewType']['city'], value: 'city' },
                    { label: labels['properties'].options['viewType']['street'], value: 'street' },
                    { label: labels['properties'].options['viewType']['community'], value: 'community' },
                    { label: labels['properties'].options['viewType']['park'], value: 'park' },
                  ],
                  admin: { width: '50%', description: labels['properties'].descriptions['viewType'] },
                },
              ],
            },
          ],
        },

        // ─── Tab 7: Amenities & Extras ─────────────────────────────────
        {
          label: labels['properties'].tabs.amenitiesExtras,
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              label: labels['properties'].fields['amenities'],
              relationTo: 'amenities',
              hasMany: true,
              admin: { description: labels['properties'].descriptions['amenities'] },
            },
            {
              name: 'features',
              type: 'relationship',
              label: labels['properties'].fields['features'],
              relationTo: 'features',
              hasMany: true,
              admin: { description: labels['properties'].descriptions['features'] },
            },
            {
              type: 'collapsible',
              label: labels['properties'].tabs.utilityConnections,
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'utilities',
                  type: 'array',
                  label: labels['properties'].fields['utilities'],
                  admin: { description: labels['properties'].descriptions['utilities'] },
                  fields: [
                    { name: 'utility', type: 'relationship', label: labels['properties'].fields['utilities.utility'], relationTo: 'utilities', required: true, admin: { description: labels['properties'].descriptions['utilities.utility'] } },
                    {
                      name: 'availability',
                      type: 'select',
                      label: labels['properties'].fields['utilities.availability'],
                      options: [
                        { label: labels['properties'].options['utilities.availability']['available'], value: 'available' },
                        { label: labels['properties'].options['utilities.availability']['not_available'], value: 'not_available' },
                        { label: labels['properties'].options['utilities.availability']['unknown'], value: 'unknown' },
                      ],
                      defaultValue: 'unknown',
                      admin: { description: labels['properties'].descriptions['utilities.availability'] },
                    },
                    { name: 'details', type: 'text', label: labels['properties'].fields['utilities.details'], admin: { description: labels['properties'].descriptions['utilities.details'] } },
                  ],
                },
              ],
            },
          ],
        },

        // ─── Tab: Custom Fields ───────────────────────────────────────
        {
          label: labels['properties'].tabs.customFields,
          fields: [
            {
              name: 'customFieldValues',
              type: 'json',
              label: labels['properties'].fields['customFieldValues'],
              admin: {
                components: {
                  Field: {
                    path: '@/components/admin/PropertyCustomFieldsEditor#PropertyCustomFieldsEditor',
                  },
                },
                description: labels['properties'].descriptions['customFieldValues'],
              },
            },
          ],
        },

        // ─── Tab 8: Availability ───────────────────────────────────────
        {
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
        },

        // ─── Tab 9: Photos, Videos & Files ────────────────────────────
        {
          label: labels['properties'].tabs.photosVideosFiles,
          fields: [
            {
              name: 'propertyMedia',
              type: 'array',
              label: labels['properties'].fields['propertyMedia'],
              admin: {
                description:
                  labels['properties'].descriptions['propertyMedia'],
              },
              hooks: {
                beforeChange: [
                  ({ value }: any) => {
                    if (!Array.isArray(value)) return value
                    let coverSet = false
                    return value.map((row: any) => {
                      if (row?.isPrimary && !coverSet) {
                        coverSet = true
                        return row
                      }
                      if (row?.isPrimary) return { ...row, isPrimary: false }
                      return row
                    })
                  },
                ],
              },
              fields: [
                {
                  name: 'media',
                  type: 'upload',
                  label: labels['properties'].fields['propertyMedia.media'],
                  relationTo: 'media',
                  required: true,
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    description: labels['properties'].descriptions['propertyMedia.media'],
                  },
                },
                { name: 'isPrimary', type: 'checkbox', label: labels['properties'].fields['propertyMedia.isPrimary'], defaultValue: false, admin: { description: labels['properties'].descriptions['propertyMedia.isPrimary'] } },
                { name: 'sortOrder', type: 'number', label: labels['properties'].fields['propertyMedia.sortOrder'], defaultValue: 0, admin: { description: labels['properties'].descriptions['propertyMedia.sortOrder'] } },
                { name: 'caption', type: 'text', label: labels['properties'].fields['propertyMedia.caption'], localized: true, admin: { description: labels['properties'].descriptions['propertyMedia.caption'] } },
                { name: 'altText', type: 'text', label: labels['properties'].fields['propertyMedia.altText'], localized: true, admin: { description: labels['properties'].descriptions['propertyMedia.altText'] } },
              ],
            },
            {
              name: 'videos',
              type: 'array',
              label: labels['properties'].tabs.videoLinks,
              admin: { description: labels['properties'].descriptions['videos'] },
              fields: [
                { name: 'videoUrl', type: 'text', label: labels['properties'].fields['videos.videoUrl'], required: true, admin: { description: labels['properties'].descriptions['videos.videoUrl'] } },
                {
                  name: 'provider',
                  type: 'select',
                  label: labels['properties'].fields['videos.provider'],
                  options: [
                    { label: labels['properties'].options['videos.provider']['youtube'], value: 'youtube' },
                    { label: labels['properties'].options['videos.provider']['vimeo'], value: 'vimeo' },
                    { label: labels['properties'].options['videos.provider']['self_hosted'], value: 'self_hosted' },
                  ],
                  defaultValue: 'youtube',
                  admin: { description: labels['properties'].descriptions['videos.provider'] },
                },
                {
                  name: 'thumbnail',
                  type: 'upload',
                  label: labels['properties'].fields['videos.thumbnail'],
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    description: labels['properties'].descriptions['videos.thumbnail'],
                  },
                },
                { name: 'duration', type: 'text', label: labels['properties'].fields['videos.duration'], admin: { description: labels['properties'].descriptions['videos.duration'] } },
                { name: 'caption', type: 'text', label: labels['properties'].fields['videos.caption'], localized: true, admin: { description: labels['properties'].descriptions['videos.caption'] } },
              ],
            },
            {
              name: 'virtualTours',
              type: 'array',
              label: labels['properties'].tabs.virtual360TourLinks,
              admin: { description: labels['properties'].descriptions['virtualTours'] },
              fields: [
                { name: 'tourUrl', type: 'text', label: labels['properties'].fields['virtualTours.tourUrl'], required: true, admin: { description: labels['properties'].descriptions['virtualTours.tourUrl'] } },
                { name: 'provider', type: 'text', label: labels['properties'].fields['virtualTours.provider'], admin: { description: labels['properties'].descriptions['virtualTours.provider'] } },
                {
                  name: 'thumbnail',
                  type: 'upload',
                  label: labels['properties'].fields['virtualTours.thumbnail'],
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    description: labels['properties'].descriptions['virtualTours.thumbnail'],
                  },
                },
              ],
            },
            {
              name: 'floorPlans',
              type: 'array',
              label: labels['properties'].tabs.floorPlanFiles,
              admin: { description: labels['properties'].descriptions['floorPlans'] },
              fields: [
                { name: 'title', type: 'text', label: labels['properties'].fields['floorPlans.title'], required: true, localized: true, admin: { description: labels['properties'].descriptions['floorPlans.title'] } },
                {
                  name: 'file',
                  type: 'upload',
                  label: labels['properties'].fields['floorPlans.file'],
                  relationTo: 'media',
                  required: true,
                  filterOptions: imageOrPdfFilterOptions,
                  validate: validateImageOrPdf,
                  admin: {
                    description: labels['properties'].descriptions['floorPlans.file'],
                  },
                },
                { name: 'floor', type: 'text', label: labels['properties'].fields['floorPlans.floor'], localized: true, admin: { description: labels['properties'].descriptions['floorPlans.floor'] } },
                { name: 'area', type: 'number', label: labels['properties'].fields['floorPlans.area'], min: 0, admin: { description: labels['properties'].descriptions['floorPlans.area'] } },
                { name: 'bedrooms', type: 'number', label: labels['properties'].fields['floorPlans.bedrooms'], min: 0, admin: { description: labels['properties'].descriptions['floorPlans.bedrooms'] } },
                { name: 'bathrooms', type: 'number', label: labels['properties'].fields['floorPlans.bathrooms'], min: 0, admin: { description: labels['properties'].descriptions['floorPlans.bathrooms'] } },
                { name: 'sortOrder', type: 'number', label: labels['properties'].fields['floorPlans.sortOrder'], defaultValue: 0, admin: { description: labels['properties'].descriptions['floorPlans.sortOrder'] } },
              ],
            },
            {
              name: 'propertyDocuments',
              type: 'array',
              label: labels['properties'].tabs.legalPropertyDocuments,
              admin: { description: labels['properties'].descriptions['propertyDocuments'] },
              fields: [
                { name: 'documentType', type: 'relationship', label: labels['properties'].fields['propertyDocuments.documentType'], relationTo: 'document-types', required: true, admin: { description: labels['properties'].descriptions['propertyDocuments.documentType'] } },
                {
                  name: 'accessLevel',
                  type: 'select',
                  label: labels['properties'].fields['propertyDocuments.accessLevel'],
                  options: [
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['public'], value: 'public' },
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['customer'], value: 'customer' },
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['agent'], value: 'agent' },
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['manager'], value: 'manager' },
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['admin'], value: 'admin' },
                    { label: labels['properties'].options['propertyDocuments.accessLevel']['super_admin'], value: 'super_admin' },
                  ],
                  defaultValue: 'public',
                  admin: { description: labels['properties'].descriptions['propertyDocuments.accessLevel'] },
                },
                {
                  name: 'file',
                  type: 'upload',
                  label: labels['properties'].fields['propertyDocuments.file'],
                  relationTo: 'media',
                  required: true,
                  filterOptions: imageOrPdfFilterOptions,
                  validate: validateImageOrPdf,
                  admin: {
                    description: labels['properties'].descriptions['propertyDocuments.file'],
                  },
                },
                { name: 'required', type: 'checkbox', label: labels['properties'].fields['propertyDocuments.required'], defaultValue: false, admin: { description: labels['properties'].descriptions['propertyDocuments.required'] } },
              ],
            },
          ],
        },

        // ─── Tab 10: Agents & Ownership ───────────────────────────────
        {
          label: labels['properties'].tabs.agentAssignment,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'project', type: 'relationship', label: labels['properties'].fields['project'], relationTo: 'projects', index: true, admin: { width: '50%', description: labels['properties'].descriptions['project'] } },
                { name: 'developer', type: 'relationship', label: labels['properties'].fields['developer'], relationTo: 'developers', index: true, admin: { width: '50%', description: labels['properties'].descriptions['developer'] } },
              ],
            },
            {
              name: 'agentAssignments',
              type: 'array',
              label: labels['properties'].tabs.assignedAgents,
              admin: { description: labels['properties'].descriptions['agentAssignments'] },
              fields: [
                { name: 'agent', type: 'relationship', label: labels['properties'].fields['agentAssignments.agent'], relationTo: 'users', required: true, filterOptions: { role: { equals: 'agent' } }, admin: { description: labels['properties'].descriptions['agentAssignments.agent'] } },
                {
                  name: 'assignmentType',
                  type: 'select',
                  label: labels['properties'].fields['agentAssignments.assignmentType'],
                  options: [
                    { label: labels['properties'].options['agentAssignments.assignmentType']['primary'], value: 'primary' },
                    { label: labels['properties'].options['agentAssignments.assignmentType']['secondary'], value: 'secondary' },
                  ],
                  defaultValue: 'primary',
                  admin: { description: labels['properties'].descriptions['agentAssignments.assignmentType'] },
                },
                 { name: 'assignedBy', type: 'relationship', label: labels['properties'].fields['agentAssignments.assignedBy'], relationTo: 'users', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: labels['properties'].descriptions['agentAssignments.assignedBy'] } },
                 { name: 'assignedAt', type: 'date', label: labels['properties'].fields['agentAssignments.assignedAt'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: labels['properties'].descriptions['agentAssignments.assignedAt'] } },
                { name: 'isPrimary', type: 'checkbox', label: labels['properties'].fields['agentAssignments.isPrimary'], defaultValue: true, admin: { description: labels['properties'].descriptions['agentAssignments.isPrimary'] } },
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
              label: labels['properties'].fields['assignedAgent'],
              relationTo: 'users',
              index: true,
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              filterOptions: { role: { equals: 'agent' } },
              admin: { description: labels['properties'].descriptions['assignedAgent'] },
            },
            {
              type: 'row',
              fields: [
                { name: 'ownerId', type: 'relationship', label: labels['properties'].fields['ownerId'], relationTo: 'users', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['ownerId'] } },
                {
                  name: 'ownerType',
                  type: 'select',
                  label: labels['properties'].fields['ownerType'],
                  options: [
                    { label: labels['properties'].options['ownerType']['individual'], value: 'individual' },
                    { label: labels['properties'].options['ownerType']['company'], value: 'company' },
                    { label: labels['properties'].options['ownerType']['developer'], value: 'developer' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: labels['properties'].descriptions['ownerType'] },
                },
              ],
            },
            {
              type: 'collapsible',
              label: labels['properties'].tabs.legalReferences,
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'titleDeedReference', type: 'text', label: labels['properties'].fields['titleDeedReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['titleDeedReference'] } },
                    { name: 'municipalityReference', type: 'text', label: labels['properties'].fields['municipalityReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['municipalityReference'] } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'propertyRegistrationNumber', type: 'text', label: labels['properties'].fields['propertyRegistrationNumber'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['propertyRegistrationNumber'] } },
                    { name: 'ownerReference', type: 'text', label: labels['properties'].fields['ownerReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['ownerReference'] } },
                  ],
                },
                {
                  name: 'legalStatus',
                  type: 'select',
                  label: labels['properties'].fields['legalStatus'],
                  options: [
                    { label: labels['properties'].options['legalStatus']['clear'], value: 'clear' },
                    { label: labels['properties'].options['legalStatus']['disputed'], value: 'disputed' },
                    { label: labels['properties'].options['legalStatus']['pending'], value: 'pending' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { description: labels['properties'].descriptions['legalStatus'] },
                },
              ],
            },
          ],
        },

        // ─── Tab 11: Admin & Internal Records ─────────────────────────
        {
          label: labels['properties'].tabs.internalAdminOnly,
          fields: [
            {
              name: 'reference',
              type: 'text',
              label: labels['properties'].fields['reference'],
              unique: true,
              index: true,
              admin: { readOnly: true, description: labels['properties'].descriptions['reference'] },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
            },
            {
              name: 'propertyCondition',
              type: 'select',
              label: labels['properties'].fields['propertyCondition'],
              options: [
                { label: labels['properties'].options['propertyCondition']['new'], value: 'new' },
                { label: labels['properties'].options['propertyCondition']['excellent'], value: 'excellent' },
                { label: labels['properties'].options['propertyCondition']['good'], value: 'good' },
                { label: labels['properties'].options['propertyCondition']['needs_renovation'], value: 'needs_renovation' },
                { label: labels['properties'].options['propertyCondition']['under_renovation'], value: 'under_renovation' },
              ],
              admin: { description: labels['properties'].descriptions['propertyCondition'] },
            },
            {
              name: 'statusHistory',
              type: 'array',
              label: labels['properties'].tabs.statusChangeHistory,
              admin: { readOnly: true, description: labels['properties'].descriptions['statusHistory'] },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              fields: [
                { name: 'from', type: 'text', label: labels['properties'].fields['statusHistory.from'] },
                { name: 'to', type: 'text', label: labels['properties'].fields['statusHistory.to'] },
                { name: 'changedBy', type: 'relationship', label: labels['properties'].fields['statusHistory.changedBy'], relationTo: 'users' },
                { name: 'changedAt', type: 'date', label: labels['properties'].fields['statusHistory.changedAt'] },
                { name: 'reason', type: 'text', label: labels['properties'].fields['statusHistory.reason'] },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'featured', type: 'checkbox', label: labels['properties'].fields['featured'], defaultValue: false, index: true, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['featured'] } },
                { name: 'featuredUntil', type: 'date', label: labels['properties'].fields['featuredUntil'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['featuredUntil'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'publishedAt', type: 'date', label: labels['properties'].fields['publishedAt'], admin: { readOnly: true, width: '50%', description: labels['properties'].descriptions['publishedAt'] } },
                { name: 'expiresAt', type: 'date', label: labels['properties'].fields['expiresAt'], admin: { width: '50%', description: labels['properties'].descriptions['expiresAt'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'verifiedAt', type: 'date', label: labels['properties'].fields['verifiedAt'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['verifiedAt'] } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'internalNotes', type: 'textarea', label: labels['properties'].fields['internalNotes'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['internalNotes'] } },
                { name: 'rejectionReason', type: 'textarea', label: labels['properties'].fields['rejectionReason'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['rejectionReason'] } },
              ],
            },
          ],
        },
        {
          label: labels['properties'].tabs.ratingsReviews,
          fields: [ratingSummaryField('properties', REVIEW_CRITERIA.property)],
        },

      ],
    },
  ],
  hooks: {
    afterRead: [redactCustomFieldValues],
    beforeValidate: [generatePropertySlug, enforceStatusTransition, validatePropertyCustomFieldValues],
    beforeChange: [
      applyPropertyDefaults,
      setPropertyReferenceAndDates,
      syncPrimaryAgent,
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.assignedAgent === undefined) {
          data.assignedAgent = req.user.id
        }
        return data
      },
    ],
    afterChange: [
      syncPropertyToQdrant,
      notifySavedSearchMatches,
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
