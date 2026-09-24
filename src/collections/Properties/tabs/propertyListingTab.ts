import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { PayloadAiPluginLexicalEditorFeature } from '@ai-stack/payloadcms'
import { fieldAdminOnly } from '@/access'
import { coerceRichText } from '@/lib/richtext'

export const propertyListingTab: Tab = {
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
          // Localized so the Arabic page can carry an Arabic URL. `required` is
          // deliberately NOT set: Payload makes a required localized field
          // NOT NULL in the `_locales` table, which turns any `ar` write that
          // omits the slug into a hard validation error. The generation hook
          // supplies a slug per locale, and a missing one falls back to the
          // English slug rather than failing the write.
          name: 'slug',
          type: 'text',
          label: labels['properties'].fields['slug'],
          localized: true,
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
}
