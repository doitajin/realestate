import type { CollectionConfig } from 'payload'
import { isAuthenticated, mediaRead, uploadedByWrite, deleteSuperAdminOnly, fieldInternalOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { en: labels["media"].labels.singular.en, ar: labels["media"].labels.singular.ar }, plural: { en: labels["media"].labels.plural.en, ar: labels["media"].labels.plural.ar } },
  admin: {
    useAsTitle: 'alt',
    group: labels['media'].group,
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
      access: { read: fieldInternalOnly },
      admin: { readOnly: true, description: { en: 'User who uploaded this file.', ar: 'المستخدم الذي رفع هذا الملف.' } },
      index: true,
      label: labels['media'].fields.uploadedBy,
    },
    {
      name: 'alt',
      type: 'text',
      localized: true, label: labels['media'].fields.alt,
    },
    {
      name: 'caption',
      type: 'text',
      localized: true, label: labels['media'].fields.caption,
    },
    {
      name: 'type',
      type: 'select',
      label: labels['media'].fields.type,
      options: [
        { label: { en: 'Image', ar: 'صورة' }, value: 'image' },
        { label: { en: 'Floor Plan', ar: 'مخطط طابق' }, value: 'floor_plan' },
        { label: { en: 'Video', ar: 'فيديو' }, value: 'video' },
        { label: { en: 'Brochure', ar: 'كتيب' }, value: 'brochure' },
        { label: { en: 'Virtual Tour', ar: 'جولة افتراضية' }, value: 'virtual_tour' },
      ],
      defaultValue: 'image',
    },
  ],
}

