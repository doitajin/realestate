import type { CollectionConfig } from 'payload'
import { isPublic, isAuthenticated, permUpdate, deleteSuperAdminOnly } from '@/access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'alt',
    group: 'Listings',
  },
  upload: {
    staticDir: 'media',
    adminThumbnail: 'thumbnail',
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 800, height: 600, position: 'centre' },
      { name: 'medium', width: 1200, height: 900, position: 'centre' },
      { name: 'large', width: 1920, height: 1080, position: 'centre' },
    ],
    mimeTypes: ['image/*', 'application/pdf', 'video/*'],
  },
  access: {
    read: isPublic,
    create: isAuthenticated,
    update: permUpdate('media'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
    {
      name: 'caption',
      type: 'text',
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Image', value: 'image' },
        { label: 'Floor Plan', value: 'floor_plan' },
        { label: 'Video', value: 'video' },
        { label: 'Brochure', value: 'brochure' },
        { label: 'Virtual Tour', value: 'virtual_tour' },
      ],
      defaultValue: 'image',
    },
  ],
}
