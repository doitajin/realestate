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
import { generatePropertySlug, setPropertyReferenceAndDates, enforceStatusTransition, syncPrimaryAgent, applyPropertyDefaults } from '@/hooks/property.hooks'
import { writeAudit } from '@/lib/audit'
import { coerceRichText } from '@/lib/richtext'

export const Properties: CollectionConfig = {
  slug: 'properties',
  admin: {
    useAsTitle: 'title',
    group: 'Listings',
    defaultColumns: ['title', 'status', 'purpose', 'price', 'location', 'assignedAgent'],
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
          label: 'Property Listing',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  label: 'Listing Title',
                  required: true,
                  localized: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'The main headline shown to buyers and renters on the website. Make it descriptive — e.g. "Spacious 3-Bedroom Villa with Sea View in Muscat Hills".',
                  },
                },
                {
                  name: 'shortTitle',
                  type: 'text',
                  label: 'Short Display Name',
                  localized: true,
                  admin: {
                    width: '50%',
                    description: 'A shorter version used in search result cards and listing grids. Keep it under 40 characters.',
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
                  label: 'URL Slug (Web Address)',
                  required: true,
                  unique: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: 'Auto-generated from the title. Forms the web address for this listing (e.g. /properties/luxury-villa-muscat). Leave blank to auto-fill.',
                  },
                },
                {
                  name: 'externalReference',
                  type: 'text',
                  label: 'External Reference / Portal ID',
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'Your agency internal code or portal ID (e.g. ORN12345, PROP-2024-001).',
                  },
                },
              ],
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              label: 'Brief Summary',
              localized: true,
              admin: {
                description: '1-2 sentence overview shown in search results and listing cards. This is the first text a buyer or renter reads — make it compelling.',
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: 'Full Property Description',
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
                description: 'Detailed write-up for the property dedicated page. Include highlights, features, location benefits, and any special selling points. Use the AI button to help draft or improve the text.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'purpose',
                  type: 'select',
                  label: 'Listing Purpose',
                  options: [
                    { label: 'For Sale', value: 'sale' },
                    { label: 'For Rent', value: 'rent' },
                    { label: 'For Lease (Long-Term)', value: 'lease' },
                  ],
                  defaultValue: 'sale',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'Is this property being sold, rented out, or offered on a long-term lease?',
                  },
                },
                {
                  name: 'category',
                  type: 'select',
                  label: 'Property Category',
                  options: [
                    { label: 'Residential (Home / Apartment)', value: 'residential' },
                    { label: 'Commercial (Office / Shop / Warehouse)', value: 'commercial' },
                    { label: 'Land / Plot', value: 'land' },
                  ],
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'The broad category this property falls under. This controls which additional fields appear on other tabs.',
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
                  label: 'Property Type',
                  relationTo: 'property-types',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'Choose a specific property type (e.g. Apartment, Villa, Townhouse, Office, Shop). Types are managed in Catalog.',
                  },
                },
                {
                  name: 'propertySubtype',
                  type: 'relationship',
                  label: 'Property Sub-Type',
                  relationTo: 'property-subtypes',
                  index: true,
                  filterOptions: ({ data }) =>
                    data?.propertyType ? { parentType: { equals: data.propertyType } } : true,
                  admin: {
                    width: '50%',
                    description: 'A more specific classification (e.g. Studio, Penthouse, Corner Unit). Options update based on the selected Property Type above.',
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
                  label: 'Listing Promotion Tier',
                  options: [
                    { label: 'Standard — Regular listing', value: 'standard' },
                    { label: 'Featured — Highlighted on search results', value: 'featured' },
                    { label: 'Premium — Top placement across the site', value: 'premium' },
                    { label: 'New Launch — Just released or off-plan', value: 'new_launch' },
                  ],
                  defaultValue: 'standard',
                  admin: {
                    width: '50%',
                    description: 'Controls how prominently this listing is displayed. Featured and Premium listings appear higher in search results.',
                  },
                },
                {
                  name: 'listingSource',
                  type: 'select',
                  label: 'How Was This Listing Added?',
                  options: [
                    { label: 'Website — Added through the website', value: 'website' },
                    { label: 'Agent — Added by an agent', value: 'agent' },
                    { label: 'Import — Imported from a data file', value: 'import' },
                    { label: 'Portal — Sourced from a property portal', value: 'portal' },
                  ],
                  defaultValue: 'website',
                  admin: {
                    width: '50%',
                    description: 'Records where this listing originated. Useful for tracking which channels generate the most listings.',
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
                  label: 'Listing Status',
                  options: [
                    { label: 'Draft — Not yet submitted', value: 'draft' },
                    { label: 'Pending Review — Awaiting approval', value: 'pending_review' },
                    { label: 'Approved — Ready to publish', value: 'approved' },
                    { label: 'Published — Live on the website', value: 'published' },
                    { label: 'Reserved — Held for a buyer or renter', value: 'reserved' },
                    { label: 'Sold — Property has been sold', value: 'sold' },
                    { label: 'Rented — Property is now rented', value: 'rented' },
                    { label: 'Leased — Property is leased out', value: 'leased' },
                    { label: 'Withdrawn — Removed from market', value: 'withdrawn' },
                    { label: 'Expired — Listing has expired', value: 'expired' },
                    { label: 'Rejected — Did not pass review', value: 'rejected' },
                    { label: 'Archived — Closed, no longer active', value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  required: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: 'The current stage of this listing in the workflow. Only admins can change the status. Start with "Draft" and submit for review.',
                  },
                },
                {
                  name: 'visibility',
                  type: 'select',
                  label: 'Who Can See This Listing?',
                  options: [
                    { label: 'Public — Visible to everyone on the website', value: 'public' },
                    { label: 'Private — Hidden from public search', value: 'private' },
                  ],
                  defaultValue: 'public',
                  required: true,
                  admin: {
                    width: '50%',
                    description: 'Set to "Private" to hide this listing from the public website while keeping it accessible internally.',
                  },
                },
              ],
            },
            {
              name: 'internalTitle',
              type: 'text',
              label: 'Internal Reference Title (Staff Only)',
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                description: 'An internal nickname or code used by staff only — never shown publicly. Useful for quick identification in the admin panel.',
              },
            },
          ],
        },

        // ─── Tab 2: Price & Costs ──────────────────────────────────────
        {
          label: 'Price & Costs',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  label: 'Asking Price ',
                  required: true,
                  index: true,
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The listed sale or rent price in Omani Rials. For rentals, this is the price per period (see "Price is Per" below).',
                  },
                },
                {
                  name: 'priceType',
                  type: 'select',
                  label: 'Price Negotiability',
                  options: [
                    { label: 'Fixed — Non-negotiable price', value: 'fixed' },
                    { label: 'Negotiable — Open to offers', value: 'negotiable' },
                    { label: 'On Request — Contact agent for price', value: 'on_request' },
                  ],
                  defaultValue: 'fixed',
                  admin: {
                    width: '50%',
                    description: 'Is the asking price firm, or is there room to negotiate? "On Request" hides the price and prompts buyers to contact the agent.',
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
                  label: 'Price is Per...',
                  options: [
                    { label: 'Total (One-time / Full price)', value: 'total' },
                    { label: 'Daily', value: 'daily' },
                    { label: 'Weekly', value: 'weekly' },
                    { label: 'Monthly', value: 'monthly' },
                    { label: 'Quarterly (every 3 months)', value: 'quarterly' },
                    { label: 'Half Yearly (every 6 months)', value: 'half_yearly' },
                    { label: 'Yearly / Annual', value: 'yearly' },
                  ],
                  defaultValue: 'total',
                  admin: {
                    width: '50%',
                    description: 'For rentals — is the price above per month, per year, etc.? For sales, keep as "Total".',
                  },
                },
                {
                  name: 'originalPrice',
                  type: 'number',
                  label: 'Original / Previous Price ',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The price before any reduction. If set, the website may show a "Price Reduced" badge or strikethrough original price.',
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
                  label: 'Minimum Acceptable Price ',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The lowest price the seller or agent will accept. This is internal — never shown publicly. Used by agents during negotiations.',
                  },
                },
                {
                  name: 'depositAmount',
                  type: 'number',
                  label: 'Security Deposit ',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The refundable security deposit amount required, typically for rental properties.',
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
                  label: 'Annual Service Charge (OMR/year)',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'Yearly community or building service fee charged to the owner — covers shared area maintenance, security, landscaping etc.',
                  },
                },
                {
                  name: 'maintenanceFee',
                  type: 'number',
                  label: 'Annual Maintenance Fee (OMR/year)',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'Annual fee paid to building management for maintaining common areas and facilities.',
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
                  label: 'Homeowners Association (HOA) Fee (OMR/year)',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'Annual HOA or community management fee. Covers shared amenities management in gated communities and master developments.',
                  },
                },
                {
                  name: 'commissionAmount',
                  type: 'number',
                  label: 'Agent Commission (Staff Only)',
                  min: 0,
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: 'The commission earned by the agent on this listing. Visible to staff only — never shown publicly.',
                  },
                },
              ],
            },
            {
              name: 'commissionType',
              type: 'select',
              label: 'Commission Type (Staff Only)',
              options: [
                { label: 'Fixed Amount ', value: 'fixed' },
                { label: 'Percentage of Sale Price (%)', value: 'percent' },
              ],
              defaultValue: 'fixed',
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                description: 'Is the commission a fixed OMR amount or a percentage of the sale/rent price?',
              },
            },
            {
              name: 'currency',
              type: 'select',
              label: 'Currency',
              options: [{ label: 'OMR — Omani Rial', value: 'OMR' }],
              defaultValue: 'OMR',
              required: true,
              admin: {
                readOnly: true,
                description: 'The currency for all prices on this listing. Currently fixed to OMR. Change the global currency in Site Settings.',
              },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
            },
          ],
        },

        // ─── Tab 3: Location & Address ─────────────────────────────────
        {
          label: 'Location & Address',
          fields: [
            {
              name: 'location',
              type: 'relationship',
              label: 'Area / District',
              relationTo: 'locations',
              required: true,
              index: true,
              admin: {
                description: 'Select the general area or district where this property is located. Locations are managed in the Catalog section.',
              },
            },
            {
              type: 'collapsible',
              label: 'Full Address Details (expand to fill in)',
              admin: { initCollapsed: false },
              fields: [
                {
                  name: 'address',
                  type: 'group',
                  label: 'Address Breakdown',
                  fields: [
                    { name: 'country', type: 'text', label: 'Country', admin: { description: 'e.g. Oman' } },
                    { name: 'governorate', type: 'text', label: 'Governorate', admin: { description: 'e.g. Muscat, Dhofar, North Al Batinah' } },
                    { name: 'wilayat', type: 'text', label: 'Wilayat (Province / District)', admin: { description: 'e.g. Seeb, Mutrah, Bawshar' } },
                    { name: 'city', type: 'text', label: 'City', admin: { description: 'e.g. Muscat, Salalah, Sohar' } },
                    { name: 'area', type: 'text', label: 'Neighbourhood / Area Name', admin: { description: 'e.g. Madinat Al Sultan Qaboos, Al Khuwair, Qurum' } },
                    { name: 'neighborhood', type: 'text', label: 'Sub-Area / Street District', admin: { description: 'A more specific local area within the neighbourhood' } },
                    { name: 'street', type: 'text', label: 'Street Name', admin: { description: 'Road or street name the property is on' } },
                    { name: 'buildingName', type: 'text', label: 'Building or Complex Name', admin: { description: 'e.g. Al Mouj Tower, Muscat Hills Residences' } },
                    { name: 'buildingNumber', type: 'text', label: 'Building Number', admin: { description: 'Official building or villa number' } },
                    { name: 'floorNumber', type: 'text', label: 'Floor Number', admin: { description: 'Which floor the unit is on (e.g. Floor 5, Ground, Mezzanine)' } },
                    { name: 'unitNumber', type: 'text', label: 'Unit / Apartment Number', admin: { description: 'The specific apartment or office unit number (e.g. Apt 302, Unit B-12)' } },
                    { name: 'postalCode', type: 'text', label: 'Postal Code / P.O. Box', admin: { description: 'Postal code or P.O. Box number if applicable' } },
                    { name: 'landmark', type: 'text', label: 'Nearest Landmark', admin: { description: 'Well-known nearby place to help locate the property (e.g. Near Al Araimi Boulevard)' } },
                    { name: 'addressLine', type: 'text', label: 'Full Address (Single Line)', localized: true, admin: { description: 'The complete address written as one readable line — shown on the property page.' } },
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
                  label: 'Map Latitude (GPS)',
                  min: -90,
                  max: 90,
                  admin: {
                    width: '50%',
                    description: 'GPS latitude coordinate — the North/South position (e.g. 23.588). Use the map picker below to fill this automatically.',
                  },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  label: 'Map Longitude (GPS)',
                  min: -180,
                  max: 180,
                  admin: {
                    width: '50%',
                    description: 'GPS longitude coordinate — the East/West position (e.g. 58.382). Use the map picker below to fill this automatically.',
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
                  label: 'Map Zoom Level',
                  min: 0,
                  max: 22,
                  admin: {
                    width: '50%',
                    description: 'How close the map zooms in on the property pin. 14 = street level (recommended), 10 = city level, 17 = building level.',
                  },
                },
                {
                  name: 'locationPrecision',
                  type: 'select',
                  label: 'Show Exact Location on Map?',
                  options: [
                    { label: 'Exact — Show precise pin on map', value: 'exact' },
                    { label: 'Approximate — Blur the pin location slightly', value: 'approximate' },
                    { label: 'Hidden — Do not show map', value: 'hidden' },
                  ],
                  defaultValue: 'exact',
                  admin: {
                    width: '50%',
                    description: 'Controls whether the exact property location is shown to the public. Use "Approximate" for privacy-sensitive listings.',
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
          label: 'Property Size',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'area',
                  type: 'number',
                  label: 'Total Land / Plot Area',
                  min: 0,
                  index: true,
                  admin: {
                    width: '50%',
                    description: 'The total land area including garden, yard, and outdoor space — the overall footprint of the property.',
                  },
                },
                {
                  name: 'builtUpArea',
                  type: 'number',
                  label: 'Built-Up Area (BUA)',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'All indoor enclosed space including walls and corridors. This is the most commonly advertised size.',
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
                  label: 'Usable Floor Area (Carpet Area)',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The actual indoor area you can walk on — excludes wall thickness. This is the usable living space.',
                  },
                },
                {
                  name: 'saleableArea',
                  type: 'number',
                  label: 'Saleable / Chargeable Area',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The area used to calculate the price. May include a proportional share of common areas in some buildings.',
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
                  label: 'Plot / Land Size',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'The size of the land parcel only — without any buildings on it. Mainly relevant for villas, townhouses, and land listings.',
                  },
                },
                {
                  name: 'balconyArea',
                  type: 'number',
                  label: 'Balcony Area',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'Total area of all balconies attached to this unit.',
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
                  label: 'Terrace / Roof Terrace Area',
                  min: 0,
                  admin: {
                    width: '50%',
                    description: 'Area of any terrace or rooftop outdoor space included with this property.',
                  },
                },
                {
                  name: 'areaUnit',
                  type: 'select',
                  label: 'Area Measurement Unit',
                  options: [
                    { label: 'Square Metres (sqm) — International standard', value: 'sqm' },
                    { label: 'Square Feet (sqft)', value: 'sqft' },
                  ],
                  defaultValue: 'sqm',
                  admin: {
                    width: '50%',
                    description: 'Are all the sizes above in square metres or square feet? This applies to all area fields on this tab.',
                  },
                },
              ],
            },
          ],
        },

        // ─── Tab 5: Rooms & Spaces ─────────────────────────────────────
        {
          label: 'Rooms & Spaces',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', label: 'Bedrooms', min: 0, index: true, admin: { width: '50%', description: 'Total number of bedrooms. Enter 0 for studios.' } },
                { name: 'masterBedrooms', type: 'number', label: 'Master Bedrooms (with En-Suite)', min: 0, admin: { width: '50%', description: 'Number of bedrooms that have their own attached bathroom.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bathrooms', type: 'number', label: 'Bathrooms', min: 0, index: true, admin: { width: '50%', description: 'Total number of full bathrooms (with shower or bathtub).' } },
                { name: 'guestBathrooms', type: 'number', label: 'Guest Bathrooms / Powder Rooms', min: 0, admin: { width: '50%', description: 'Half-bathrooms or WC-only rooms for guests (no shower or bath).' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'livingRooms', type: 'number', label: 'Living / Reception Rooms', min: 0, admin: { width: '50%', description: 'Number of living, lounge, or sitting rooms.' } },
                { name: 'diningRooms', type: 'number', label: 'Dining Rooms', min: 0, admin: { width: '50%', description: 'Number of separate formal dining rooms.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'kitchens', type: 'number', label: 'Kitchens', min: 0, admin: { width: '50%', description: 'Number of kitchen spaces (main kitchen + additional if any).' } },
                { name: 'maidRooms', type: 'number', label: "Maid's / Helper Rooms", min: 0, admin: { width: '50%', description: "Number of separate maid's or helper accommodation rooms." } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'maidBathrooms', type: 'number', label: "Maid's Bathrooms", min: 0, admin: { width: '50%', description: "Number of bathrooms attached to the maid's room(s)." } },
                { name: 'studyRooms', type: 'number', label: 'Study / Home Office Rooms', min: 0, admin: { width: '50%', description: 'Dedicated study or home office rooms.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'storageRooms', type: 'number', label: 'Storage Rooms / Storerooms', min: 0, admin: { width: '50%', description: 'Number of dedicated storage, utility, or storerooms.' } },
                { name: 'laundryRooms', type: 'number', label: 'Laundry / Utility Rooms', min: 0, admin: { width: '50%', description: 'Separate laundry or utility rooms (not laundry areas within bathrooms).' } },
              ],
            },
            {
              name: 'parkingSpaces',
              type: 'number',
              label: 'Parking Spaces (for This Unit)',
              min: 0,
              admin: { description: 'Number of dedicated parking bays or garage spaces included with this property unit.' },
            },
            {
              type: 'collapsible',
              label: 'Commercial Spaces (shown for Commercial properties only)',
              admin: { initCollapsed: true, condition: (data) => data?.category === 'commercial' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'officeRooms', type: 'number', label: 'Private Office Rooms', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Number of enclosed private office rooms.' } },
                    { name: 'retailArea', type: 'number', label: 'Retail / Shop Floor Area (sqm)', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Total retail or shop floor space available to customers.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'warehouseArea', type: 'number', label: 'Warehouse / Storage Area (sqm)', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Total warehouse or back-of-house storage space.' } },
                    { name: 'showroomArea', type: 'number', label: 'Showroom / Display Area (sqm)', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Dedicated showroom or display floor space.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'loadingBays', type: 'number', label: 'Loading Bays / Docks', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Number of truck or van loading bays for deliveries.' } },
                    { name: 'ceilingHeight', type: 'number', label: 'Internal Ceiling Height (metres)', min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: 'Clear internal ceiling height in metres — important for warehouses and showrooms.' } },
                  ],
                },
                { name: 'powerCapacity', type: 'number', label: 'Power / Electrical Capacity (kW)', min: 0, admin: { condition: (data) => data?.category === 'commercial', description: 'Available electrical supply capacity in kilowatts. Important for factories, restaurants, and data-intensive businesses.' } },
              ],
            },
            {
              type: 'collapsible',
              label: 'Land Details (shown for Land / Plot properties only)',
              admin: { initCollapsed: true, condition: (data) => data?.category === 'land' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'plotNumber', type: 'text', label: 'Plot / Parcel Number', admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'The official government-assigned plot or parcel number from the title deed.' } },
                    {
                      name: 'landUse',
                      type: 'select',
                      label: 'Permitted Land Use',
                      options: [
                        { label: 'Residential — Homes and apartments', value: 'residential' },
                        { label: 'Commercial — Offices and retail', value: 'commercial' },
                        { label: 'Industrial — Factories and warehouses', value: 'industrial' },
                        { label: 'Agricultural — Farming use', value: 'agricultural' },
                        { label: 'Mixed Use — Multiple permitted uses', value: 'mixed_use' },
                      ],
                      admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'What the land is officially approved and zoned for by the municipality.' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'zoning', type: 'text', label: 'Zoning Classification Code', admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'Town planning zone code assigned by the municipality (e.g. R1, C2, I3).' } },
                    { name: 'frontage', type: 'number', label: 'Road Frontage (metres)', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'Width of the plot along the road frontage. Wider frontage is generally more valuable.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'depth', type: 'number', label: 'Plot Depth (metres)', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'Depth of the land measured from front to back (perpendicular to the road).' } },
                    { name: 'roadWidth', type: 'number', label: 'Adjoining Road Width (metres)', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'Width of the road or street directly adjacent to the plot.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'numberOfRoads', type: 'number', label: 'Number of Road-Facing Sides', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'How many sides of the plot face a public road. Corner plots facing 2+ roads are typically more valuable.' } },
                    { name: 'cornerPlot', type: 'checkbox', label: 'Corner Plot?', admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'Tick if this plot sits on a street corner (two road-facing sides). Corner plots command a premium.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'buildableArea', type: 'number', label: 'Buildable / Construction Area (sqm)', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'The area of the plot you are actually permitted to build on (after setbacks and municipality restrictions).' } },
                    { name: 'far', type: 'number', label: 'Floor Area Ratio (FAR)', min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: 'The ratio of total built-up area allowed vs. the plot size — set by the municipality. e.g. FAR 2 on 500sqm = you can build 1,000sqm total.' } },
                  ],
                },
                { name: 'allowedFloors', type: 'number', label: 'Maximum Floors Permitted', min: 0, admin: { condition: (data) => data?.category === 'land', description: 'The maximum number of floors (storeys) that the planning authority allows on this plot.' } },
              ],
            },
          ],
        },

        // ─── Tab 6: Building Details ───────────────────────────────────
        {
          label: 'Building Details',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'numberOfFloors', type: 'number', label: 'Total Floors in the Building', min: 0, admin: { width: '50%', description: 'How many floors does the entire building have (not just this unit)?' } },
                { name: 'numberOfUnits', type: 'number', label: 'Total Units in the Building', min: 0, admin: { width: '50%', description: 'Total number of apartments, offices, or units across the whole building.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'numberOfParkingSpaces', type: 'number', label: 'Total Building Parking Spaces', min: 0, admin: { width: '50%', description: 'Total parking capacity across the entire building (not just for this unit).' } },
                {
                  name: 'buildingCondition',
                  type: 'select',
                  label: 'Building Condition',
                  options: [
                    { label: 'Excellent — Very well maintained, like new', value: 'excellent' },
                    { label: 'Good — Well maintained with minor wear', value: 'good' },
                    { label: 'Fair — Functional but needs some upkeep', value: 'fair' },
                    { label: 'Poor — Requires significant work', value: 'poor' },
                  ],
                  admin: { width: '50%', description: 'The overall physical state and maintenance condition of the building.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'elevatorCount', type: 'number', label: 'Number of Elevators / Lifts', min: 0, admin: { width: '50%', description: 'Total number of elevators or lifts serving the building.' } },
                { name: 'yearBuilt', type: 'number', label: 'Year Built', admin: { width: '50%', description: 'The year the building was completed and handed over (e.g. 2018).' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'yearRenovated', type: 'number', label: 'Year Last Renovated', admin: { width: '50%', description: 'The year of the most recent major renovation or refurbishment.' } },
                {
                  name: 'constructionStatus',
                  type: 'select',
                  label: 'Construction Status',
                  options: [
                    { label: 'Ready — Available to move in now', value: 'ready' },
                    { label: 'Under Construction — Currently being built', value: 'under_construction' },
                    { label: 'Off Plan — Not yet started, pre-launch', value: 'off_plan' },
                    { label: 'Renovation — Currently being renovated', value: 'renovation' },
                  ],
                  admin: { width: '50%', description: 'The current construction or development stage of this property.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'constructionQuality',
                  type: 'select',
                  label: 'Finish Quality / Build Standard',
                  options: [
                    { label: 'Standard — Regular finishes and fittings', value: 'standard' },
                    { label: 'High — Premium finishes and quality fittings', value: 'high' },
                    { label: 'Luxury — Ultra-premium finishes, designer fittings', value: 'luxury' },
                  ],
                  admin: { width: '50%', description: 'Overall quality of the interior finishes, materials, and fittings.' },
                },
                { name: 'architect', type: 'text', label: 'Architect / Design Firm', admin: { width: '50%', description: 'Name of the architect or architectural firm that designed the building.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'furnishing',
                  type: 'select',
                  label: 'Furnishing Level',
                  options: [
                    { label: 'Unfurnished — Empty, no furniture included', value: 'unfurnished' },
                    { label: 'Semi-Furnished — Some fixtures and appliances included', value: 'semi_furnished' },
                    { label: 'Fully Furnished — Complete furniture and appliances included', value: 'fully_furnished' },
                  ],
                  admin: { width: '50%', description: 'Is the property being offered with or without furniture?' },
                },
                { name: 'furnishingDescription', type: 'textarea', label: 'Furnishing Details', localized: true, admin: { width: '50%', description: 'Brief description of what furniture and appliances are included (e.g. "Fully equipped kitchen, king-size bed, sofa set, TV").' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'floorNumberLevel', type: 'number', label: "This Unit's Floor Level", admin: { width: '50%', description: "Which floor is this specific unit on? (e.g. 1 = ground floor, 5 = fifth floor). Use 0 for basement." } },
                { name: 'totalFloors', type: 'number', label: 'Building Total Floors (confirmed)', min: 0, admin: { width: '50%', description: 'Total number of storeys in the building — for quick reference on this tab.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'tower', type: 'text', label: 'Tower / Wing Name', admin: { width: '50%', description: 'For multi-tower developments — specify which tower or wing (e.g. Tower A, East Wing, Marina Tower).' } },
                { name: 'buildingBlock', type: 'text', label: 'Block / Phase', admin: { width: '50%', description: 'Block number or development phase within a master community (e.g. Block 3, Phase 2).' } },
              ],
            },
            {
              name: 'floorPlanAvailable',
              type: 'checkbox',
              label: 'Floor Plan Available?',
              admin: { description: 'Tick this if a floor plan document or image is available to share with buyers. Upload the actual file in the "Photos, Videos & Files" tab.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'orientation',
                  type: 'select',
                  label: 'Unit Orientation (Faces)',
                  options: [
                    { label: 'North', value: 'north' },
                    { label: 'South', value: 'south' },
                    { label: 'East (morning sun)', value: 'east' },
                    { label: 'West (afternoon sun)', value: 'west' },
                    { label: 'North-East', value: 'north_east' },
                    { label: 'North-West', value: 'north_west' },
                    { label: 'South-East', value: 'south_east' },
                    { label: 'South-West', value: 'south_west' },
                  ],
                  admin: { width: '50%', description: 'Which compass direction does the main facade or entrance of the unit face?' },
                },
                {
                  name: 'viewType',
                  type: 'select',
                  label: 'View from Property',
                  hasMany: true,
                  options: [
                    { label: 'Sea / Ocean View', value: 'sea' },
                    { label: 'Mountain View', value: 'mountain' },
                    { label: 'Garden View', value: 'garden' },
                    { label: 'Pool View', value: 'pool' },
                    { label: 'City Skyline View', value: 'city' },
                    { label: 'Street View', value: 'street' },
                    { label: 'Community / Estate View', value: 'community' },
                    { label: 'Park / Landscape View', value: 'park' },
                  ],
                  admin: { width: '50%', description: "What can be seen from this unit's main windows or balcony? Select all that apply." },
                },
              ],
            },
          ],
        },

        // ─── Tab 7: Amenities & Extras ─────────────────────────────────
        {
          label: 'Amenities & Extras',
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              label: 'Community & Building Amenities',
              relationTo: 'amenities',
              hasMany: true,
              admin: { description: 'Select all shared facilities and amenities available to residents (e.g. Swimming Pool, Gym, Sauna, Concierge, Kids Play Area). Managed in Catalog → Amenities.' },
            },
            {
              name: 'features',
              type: 'relationship',
              label: 'Property Features & Unique Highlights',
              relationTo: 'features',
              hasMany: true,
              admin: { description: 'Select specific features of this individual unit that make it stand out (e.g. Private Pool, Smart Home, Marble Flooring, Sea View Balcony). Managed in Catalog → Features.' },
            },
            {
              type: 'collapsible',
              label: 'Utility Connections (electricity, water, gas, internet)',
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'utilities',
                  type: 'array',
                  label: 'Utility Connections',
                  admin: { description: 'Record the availability of each utility connection for this property. Add a row for each utility type.' },
                  fields: [
                    { name: 'utility', type: 'relationship', label: 'Utility Type', relationTo: 'utilities', required: true, admin: { description: 'Select the type of utility (e.g. MECO Electricity, Haya Water, Ooredoo Internet).' } },
                    {
                      name: 'availability',
                      type: 'select',
                      label: 'Connection Status',
                      options: [
                        { label: 'Available — Connected and working', value: 'available' },
                        { label: 'Not Available — Not connected', value: 'not_available' },
                        { label: 'Unknown — Status not confirmed', value: 'unknown' },
                      ],
                      defaultValue: 'unknown',
                      admin: { description: 'Is this utility currently connected and available at the property?' },
                    },
                    { name: 'details', type: 'text', label: 'Additional Details', admin: { description: 'Any extra notes (e.g. "Three-phase power", "Fibre optic ready", "Shared water tank").' } },
                  ],
                },
              ],
            },
          ],
        },

        // ─── Tab 8: Availability ───────────────────────────────────────
        {
          label: 'Availability',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'availabilityStatus',
                  type: 'select',
                  label: 'Current Availability',
                  options: [
                    { label: 'Vacant — Empty and available now', value: 'vacant' },
                    { label: 'Occupied — Currently occupied', value: 'occupied' },
                    { label: 'Available Soon — Will be free shortly', value: 'available_soon' },
                    { label: 'Under Offer — Offer received, pending', value: 'under_offer' },
                    { label: 'Reserved — Held for a specific buyer or renter', value: 'reserved' },
                  ],
                  defaultValue: 'vacant',
                  index: true,
                  admin: { width: '50%', description: 'Is the property currently vacant and ready to move into, or is someone living/working in it?' },
                },
                {
                  name: 'publicationStatus',
                  type: 'select',
                  label: 'Publication / Workflow Status',
                  options: [
                    { label: 'Draft — Not submitted yet', value: 'draft' },
                    { label: 'Pending Review — Submitted, awaiting approval', value: 'pending_review' },
                    { label: 'Approved — Reviewed and cleared to publish', value: 'approved' },
                    { label: 'Published — Live on the website', value: 'published' },
                    { label: 'Paused — Temporarily hidden from website', value: 'paused' },
                    { label: 'Archived — Closed, no longer active', value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: 'Where is this listing in the review and publication workflow? Only admins can move beyond "Draft".' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'verificationStatus',
                  type: 'select',
                  label: 'Listing Verification Status',
                  options: [
                    { label: 'Unverified — Not yet checked', value: 'unverified' },
                    { label: 'Verified — Officially confirmed and approved', value: 'verified' },
                    { label: 'Rejected — Failed verification check', value: 'rejected' },
                  ],
                  defaultValue: 'unverified',
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: 'Has this listing been officially verified by the team? Only admins can verify listings.' },
                },
                {
                  name: 'occupancyStatus',
                  type: 'select',
                  label: 'Occupancy Status',
                  options: [
                    { label: 'Vacant — Nobody is living or working in it', value: 'vacant' },
                    { label: 'Occupied — Tenant or owner currently inside', value: 'occupied' },
                    { label: 'Available Soon — Current occupant is leaving', value: 'available_soon' },
                    { label: 'Under Offer — Being negotiated with a buyer', value: 'under_offer' },
                    { label: 'Reserved — Formally held for someone', value: 'reserved' },
                  ],
                  admin: { width: '50%', description: 'Is anyone currently occupying this property? This helps agents schedule viewings.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'availableFrom', type: 'date', label: 'Available From Date', admin: { width: '50%', description: 'The earliest date the property is available for move-in or takeover.' } },
                { name: 'availableTo', type: 'date', label: 'Available Until Date', admin: { width: '50%', description: 'For short-term rentals or time-limited offers — the last date this property is available.' } },
              ],
            },
            {
              name: 'tenantStatus',
              type: 'select',
              label: 'Current Tenant Situation',
              options: [
                { label: 'No Tenant — Property is unoccupied', value: 'none' },
                { label: 'Active Tenant — Tenant currently in residence', value: 'active' },
                { label: 'On Notice Period — Tenant has given notice and is leaving', value: 'notice_period' },
              ],
              defaultValue: 'none',
              admin: { description: 'Is there a current tenant? Important for buyers who want immediate possession vs. investment buyers.' },
            },
          ],
        },

        // ─── Tab 9: Photos, Videos & Files ────────────────────────────
        {
          label: 'Photos, Videos & Files',
          fields: [
            {
              name: 'propertyMedia',
              type: 'array',
              label: 'Property Photos',
              admin: {
                description:
                  'Upload photos for this property. Add one row per photo. Tick "Set as Main Cover Photo" on ONE photo to use it as the hero/thumbnail image (only one photo can be the cover). Videos, floor plans and documents have their own sections below.',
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
                { name: 'media', type: 'upload', label: 'Upload Photo', relationTo: 'media', required: true, admin: { description: 'Click to upload a photo from your computer.' } },
                { name: 'isPrimary', type: 'checkbox', label: 'Set as Main Cover Photo?', defaultValue: false, admin: { description: 'Tick this to use this photo as the main hero/cover (thumbnail) image for this listing.' } },
                { name: 'sortOrder', type: 'number', label: 'Display Order', defaultValue: 0, admin: { description: 'Controls the order photos appear in the gallery. 0 = first, 1 = second, etc.' } },
                { name: 'caption', type: 'text', label: 'Photo Caption', localized: true, admin: { description: 'A short label shown under or on the photo (e.g. "Master Bedroom", "Pool Area", "Kitchen").' } },
                { name: 'altText', type: 'text', label: 'Accessibility Description', admin: { description: 'A short plain-text description of the image for screen readers and SEO (e.g. "Bright open-plan living room with balcony and sea view").' } },
              ],
            },
            {
              name: 'videos',
              type: 'array',
              label: 'Video Links (YouTube / Vimeo)',
              admin: { description: 'Add links to video tours or promotional videos hosted on YouTube or Vimeo. Add one row per video.' },
              fields: [
                { name: 'videoUrl', type: 'text', label: 'Video URL', required: true, admin: { description: 'Paste the full YouTube or Vimeo URL (e.g. https://www.youtube.com/watch?v=XXXXXX).' } },
                {
                  name: 'provider',
                  type: 'select',
                  label: 'Video Platform',
                  options: [
                    { label: 'YouTube', value: 'youtube' },
                    { label: 'Vimeo', value: 'vimeo' },
                    { label: 'Self-Hosted Video File', value: 'self_hosted' },
                  ],
                  defaultValue: 'youtube',
                  admin: { description: 'Which video platform is this video hosted on?' },
                },
                { name: 'thumbnail', type: 'upload', label: 'Custom Thumbnail Image', relationTo: 'media', admin: { description: 'Optional: Upload a custom thumbnail. If left blank, the YouTube/Vimeo thumbnail is used.' } },
                { name: 'duration', type: 'text', label: 'Video Duration', admin: { description: 'How long is the video? (e.g. 2:34 or "3 minutes"). Shown to visitors before they play.' } },
                { name: 'caption', type: 'text', label: 'Video Title / Caption', admin: { description: 'A short title or description for this video (e.g. "Property Walkthrough Tour").' } },
              ],
            },
            {
              name: 'virtualTours',
              type: 'array',
              label: 'Virtual / 360 Tour Links',
              admin: { description: 'Add links to 3D virtual tours (e.g. Matterport, Kuula). These create interactive walkthroughs buyers can explore online.' },
              fields: [
                { name: 'tourUrl', type: 'text', label: 'Virtual Tour URL', required: true, admin: { description: 'Paste the full link to the interactive virtual tour (e.g. https://my.matterport.com/show/?m=XXXXXX).' } },
                { name: 'provider', type: 'text', label: 'Tour Platform', admin: { description: 'Which platform hosts this tour? (e.g. Matterport, Kuula, Roundme, Pano2VR).' } },
                { name: 'thumbnail', type: 'upload', label: 'Tour Preview Image', relationTo: 'media', admin: { description: 'Upload a preview screenshot of the virtual tour to show before the user launches it.' } },
              ],
            },
            {
              name: 'floorPlans',
              type: 'array',
              label: 'Floor Plan Files',
              admin: { description: 'Upload floor plan images or PDF files. Add one row per floor plan type.' },
              fields: [
                { name: 'title', type: 'text', label: 'Floor Plan Name', required: true, admin: { description: 'e.g. "2-Bedroom Type A", "Studio Layout", "Master Suite Floor Plan".' } },
                { name: 'file', type: 'upload', label: 'Floor Plan File (Image or PDF)', relationTo: 'media', required: true, admin: { description: 'Upload the floor plan as a JPG, PNG, or PDF file.' } },
                { name: 'floor', type: 'text', label: 'Which Floor', admin: { description: 'Which floor does this plan cover? (e.g. "Ground Floor", "Floor 3", "All Floors").' } },
                { name: 'area', type: 'number', label: 'Area Shown in This Plan (sqm)', min: 0, admin: { description: 'The total area covered by this floor plan in square metres.' } },
                { name: 'bedrooms', type: 'number', label: 'Bedrooms in This Layout', min: 0, admin: { description: 'Number of bedrooms shown in this specific floor plan.' } },
                { name: 'bathrooms', type: 'number', label: 'Bathrooms in This Layout', min: 0, admin: { description: 'Number of bathrooms shown in this specific floor plan.' } },
                { name: 'sortOrder', type: 'number', label: 'Display Order', defaultValue: 0, admin: { description: 'Controls order of floor plans displayed. 0 = shown first.' } },
              ],
            },
            {
              name: 'mediaLegacy',
              type: 'upload',
              label: 'Legacy Media (Older Listings Only)',
              relationTo: 'media',
              hasMany: true,
              admin: { description: 'This field is kept for older listings migrated from the previous system. For new listings, use "Property Photos & Files" above instead.' },
            },
            {
              name: 'propertyDocuments',
              type: 'array',
              label: 'Legal & Property Documents',
              admin: { description: 'Upload important documents such as title deeds, NOC letters, permits, or survey reports. Set who is allowed to download each document.' },
              fields: [
                { name: 'documentType', type: 'relationship', label: 'Document Type', relationTo: 'document-types', required: true, admin: { description: 'What kind of document is this? (e.g. Title Deed, NOC, Permit, Survey Report). Document types are managed in the Catalog section.' } },
                {
                  name: 'accessLevel',
                  type: 'select',
                  label: 'Who Can Download This?',
                  options: [
                    { label: 'Public — Anyone visiting the website', value: 'public' },
                    { label: 'Registered Customer — Logged-in customers only', value: 'customer' },
                    { label: 'Agent — Agents and above only', value: 'agent' },
                    { label: 'Manager — Managers and above only', value: 'manager' },
                    { label: 'Admin — Admin users only', value: 'admin' },
                    { label: 'Super Admin — Super admins only', value: 'super_admin' },
                  ],
                  defaultValue: 'public',
                  admin: { description: 'Choose the minimum role required to view and download this document. Defaults to Public so documents appear on the listing — change to a higher role to restrict sensitive files (e.g. title deeds, NOCs).' },
                },
                { name: 'file', type: 'upload', label: 'Document File', relationTo: 'media', required: true, admin: { description: 'Upload the document file (PDF, Word, or image).' } },
                { name: 'required', type: 'checkbox', label: 'Required Document?', defaultValue: false, admin: { description: 'Tick if this document is mandatory for this listing to be approved.' } },
              ],
            },
          ],
        },

        // ─── Tab 10: Agents & Ownership ───────────────────────────────
        {
          label: 'Agents & Ownership',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'project', type: 'relationship', label: 'Parent Development / Project', relationTo: 'projects', index: true, admin: { width: '50%', description: 'If this unit belongs to a master development (e.g. Al Mouj Muscat, Muscat Hills), select it here.' } },
                { name: 'developer', type: 'relationship', label: 'Developer / Builder', relationTo: 'developers', index: true, admin: { width: '50%', description: 'Who built or is developing this property? Select from the developers list.' } },
              ],
            },
            {
              name: 'agentAssignments',
              type: 'array',
              label: 'Assigned Agents',
              admin: { description: 'Assign one or more agents to manage this listing. The "Primary" agent is the main contact. Add a row per agent.' },
              fields: [
                { name: 'agent', type: 'relationship', label: 'Agent', relationTo: 'users', required: true, filterOptions: { role: { equals: 'agent' } }, admin: { description: 'Select an agent from the team. Only users with the "Agent" role appear here.' } },
                {
                  name: 'assignmentType',
                  type: 'select',
                  label: 'Agent Role on This Listing',
                  options: [
                    { label: 'Primary — Main agent, handles viewings and negotiations', value: 'primary' },
                    { label: 'Secondary — Backup agent or co-listing agent', value: 'secondary' },
                  ],
                  defaultValue: 'primary',
                  admin: { description: 'Is this agent the primary handler or a supporting agent?' },
                },
                 { name: 'assignedBy', type: 'relationship', label: 'Assigned By (Admin Record)', relationTo: 'users', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: 'Auto-recorded: which admin or manager assigned this agent. Read-only for agents.' } },
                 { name: 'assignedAt', type: 'date', label: 'Assigned On Date', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: 'The date this agent was assigned to the listing.' } },
                { name: 'isPrimary', type: 'checkbox', label: 'Is Primary Agent?', defaultValue: true, admin: { description: 'Auto-managed: reflects whether this row is the primary agent. Only one can be primary.' } },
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
              label: 'Primary Agent (Auto-Synced)',
              relationTo: 'users',
              index: true,
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              filterOptions: { role: { equals: 'agent' } },
              admin: { description: 'Automatically populated from the "Assigned Agents" list above — always reflects the primary agent. Do not edit manually.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'ownerId', type: 'text', label: 'Owner ID (Staff Only)', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Internal tracking ID for the property owner. Visible to staff only.' } },
                {
                  name: 'ownerType',
                  type: 'select',
                  label: 'Owner Type (Staff Only)',
                  options: [
                    { label: 'Individual / Private Owner', value: 'individual' },
                    { label: 'Company / Corporate Owner', value: 'company' },
                    { label: 'Developer', value: 'developer' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: 'Is the property owned by a private individual, a company, or a developer? Internal use only.' },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Legal References (Staff & Admin Only)',
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'titleDeedReference', type: 'text', label: 'Title Deed Reference Number', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'The official property title deed number issued by the land registry.' } },
                    { name: 'municipalityReference', type: 'text', label: 'Municipality Reference Number', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'The municipality or government registration/approval reference number.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'propertyRegistrationNumber', type: 'text', label: 'Property Registration Number', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Formal registration number with the land registry or property authority.' } },
                    { name: 'ownerReference', type: 'text', label: "Owner's Reference Code", access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: "Internal code for the owner's file or CRM record." } },
                  ],
                },
                {
                  name: 'legalStatus',
                  type: 'select',
                  label: 'Legal Status of the Property',
                  options: [
                    { label: 'Clear — No disputes, clean title', value: 'clear' },
                    { label: 'Disputed — Under legal challenge or dispute', value: 'disputed' },
                    { label: 'Pending — Awaiting legal resolution', value: 'pending' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { description: 'The current legal standing of the property title. Only staff with internal access can view and edit.' },
                },
              ],
            },
          ],
        },

        // ─── Tab 11: Admin & Internal Records ─────────────────────────
        {
          label: 'Admin & Internal Records',
          fields: [
            {
              name: 'reference',
              type: 'text',
              label: 'System Reference Code',
              unique: true,
              index: true,
              admin: { readOnly: true, description: 'Auto-generated unique ID for this listing (e.g. PROP-00123). Cannot be edited. Used for quick identification across the system.' },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
            },
            {
              name: 'propertyCondition',
              type: 'select',
              label: 'Property Condition',
              options: [
                { label: 'New — Brand new, never occupied', value: 'new' },
                { label: 'Excellent — Like new, very well maintained', value: 'excellent' },
                { label: 'Good — Good condition with normal wear', value: 'good' },
                { label: 'Needs Renovation — Requires refurbishment', value: 'needs_renovation' },
                { label: 'Under Renovation — Currently being renovated', value: 'under_renovation' },
              ],
              admin: { description: 'The overall physical condition of the property at the time of listing.' },
            },
            {
                  name: 'ownershipType',
                  type: 'select',
                  label: 'Ownership Structure (Internal)',
                  options: [
                    { label: 'Individual / Private Person', value: 'individual' },
                    { label: 'Company / Corporate Entity', value: 'company' },
                    { label: 'Developer / Project Company', value: 'developer' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: { description: 'Internal classification of how this property is owned. Never shown publicly.' },
            },
            {
              name: 'statusHistory',
              type: 'array',
              label: 'Status Change History (Automatic Log)',
              admin: { readOnly: true, description: 'An automatic audit trail of all listing status changes. This is filled in automatically — you cannot edit it.' },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              fields: [
                { name: 'from', type: 'text', label: 'Changed From' },
                { name: 'to', type: 'text', label: 'Changed To' },
                { name: 'changedBy', type: 'relationship', label: 'Changed By', relationTo: 'users' },
                { name: 'changedAt', type: 'date', label: 'Changed On' },
                { name: 'reason', type: 'text', label: 'Reason for Change' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'featured', type: 'checkbox', label: 'Feature This Listing?', defaultValue: false, index: true, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Tick to highlight this property on the homepage, featured sections, and top of search results.' } },
                { name: 'featuredUntil', type: 'date', label: 'Featured Until Date', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Set an expiry date for the featured promotion — the listing will stop being featured after this date.' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'publishedAt', type: 'date', label: 'Published On (Auto-Set)', admin: { readOnly: true, width: '50%', description: 'Automatically recorded when the listing goes live. Cannot be edited.' } },
                { name: 'expiresAt', type: 'date', label: 'Listing Expiry Date', admin: { width: '50%', description: 'When should this listing automatically expire and be removed from the website?' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'verifiedAt', type: 'date', label: 'Verified On (Admin Only)', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Date and time this listing was officially verified by the admin team.' } },
                { name: 'customFieldValues', type: 'json', label: 'Extra Custom Data (Advanced)', admin: { description: 'Advanced: store additional custom data as key-value pairs, keyed by field names defined in Property Custom Fields. Only use if you know what you are doing.', width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'internalNotes', type: 'textarea', label: 'Internal Notes (Staff Only — Never Shown Publicly)', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'Private notes about this property for internal team use. e.g. "Owner prefers viewings on weekdays only" or "Motivated seller".' } },
                { name: 'rejectionReason', type: 'textarea', label: 'Rejection Reason (Staff Only)', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: 'If this listing was rejected during review, record the reason here. The agent will be informed separately.' } },
              ],
            },
          ],
        },

      ],
    },
  ],
  hooks: {
    beforeValidate: [generatePropertySlug, enforceStatusTransition],
    beforeChange: [
      applyPropertyDefaults,
      setPropertyReferenceAndDates,
      syncPrimaryAgent,
      ({ req, data }) => {
        if (req.user && !data.assignedAgent) data.assignedAgent = req.user.id
        return data
      },
    ],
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
