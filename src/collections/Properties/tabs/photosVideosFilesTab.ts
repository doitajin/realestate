import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import {
  imageOnlyFilterOptions,
  validateImageOnly,
  imageOrPdfFilterOptions,
  validateImageOrPdf,
} from '@/lib/uploadConstraints'

export const photosVideosFilesTab: Tab = {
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
}
