import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { t } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

export const Agents: CollectionConfig = {
  slug: 'agents',
  labels: { singular: { en: labels["agents"].labels.singular.en, ar: labels["agents"].labels.singular.ar }, plural: { en: labels["agents"].labels.plural.en, ar: labels["agents"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['agents'].group,
    // Licence validity is a Royal Decree 79/2025 disclosure requirement, so it
    // is surfaced directly in the list view.
    defaultColumns: ['name', 'licenseNumber', 'licenseExpiryDate', 'phone', 'email'],
  },
  access: {
    read: isPublic,
    create: permCreate('agents'),
    update: permUpdate('agents'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation !== 'create' && operation !== 'update') return data
        if (!data.user) return data
        const user = await req.payload.findByID({ collection: 'users', id: String(data.user), req })
        if (!user || (user as any).role !== 'agent') {
          const lang = (req.user as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'
          throw new Error(t('auth.agentRoleRequired', lang))
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['agents'].fields.name },
        { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true, admin: { width: '50%' }, label: labels['agents'].fields.user },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'licenseNumber', type: 'text', admin: { width: '50%' }, label: labels['agents'].fields.licenseNumber },
        {
          name: 'licenseExpiryDate',
          type: 'date',
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly' },
            description: {
              en: 'Royal Decree 79/2025 — brokerage may only be performed under a valid licence. Expired licences are flagged in the admin list view.',
              ar: 'المرسوم السلطاني 79/2025 — لا تُمارس الوساطة إلا بترخيص سارٍ. تظهر الرخص المنتهية في قائمة لوحة التحكم.',
            },
          },
          label: labels['agents'].fields.licenseExpiryDate,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'phone', type: 'text', localized: true, admin: { width: "50%" }, label: labels['agents'].fields.phone },
        { name: 'email', type: 'email', admin: { width: '50%' }, label: labels['agents'].fields.email },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'photo', type: 'upload', relationTo: 'media', filterOptions: imageOnlyFilterOptions, validate: validateImageOnly, admin: { width: '50%' }, label: labels['agents'].fields.photo },
      ],
    },
    { name: 'bio', type: 'textarea', localized: true, label: labels['agents'].fields.bio },
  ],
}

