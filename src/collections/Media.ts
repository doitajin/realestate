import type { CollectionConfig } from 'payload'
import { isAuthenticated, mediaRead, uploadedByWrite, deleteSuperAdminOnly } from '@/access'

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
    read: mediaRead,
    create: isAuthenticated,
    update: uploadedByWrite,
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.uploadedBy) data.uploadedBy = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, description: 'User who uploaded this file.' },
      index: true,
    },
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
