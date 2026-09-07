import type { CollectionConfig } from 'payload'
import { fieldAdminOnly, isAuthenticated, deleteSuperAdminOnly } from '@/access'
import {
  normalizeReviewTarget,
  enforceReviewRules,
  stampReviewModeration,
  syncRatingSummaryAfterChange,
  syncRatingSummaryAfterDelete,
} from '@/hooks/review.hooks'

const en = 'Reviews & Ratings'
const ar = 'التقييمات والتصنيفات'

const score = (name: string, enLabel: string, arLabel: string, description?: string) => ({
  name,
  type: 'number' as const,
  min: 1,
  max: 5,
  label: { en: enLabel, ar: arLabel },
  admin: { width: '50%', ...(description ? { description: { en: description, ar: '' } } : {}) },
})

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: {
    singular: { en: 'Review', ar: 'تقييم' },
    plural: { en: 'Reviews', ar: 'التقييمات' },
  },
  admin: {
    useAsTitle: 'title',
    group: { en, ar },
    defaultColumns: ['title', 'targetType', 'overall', 'status', 'customer', 'createdAt'],
    description: {
      en: 'Customer ratings for properties, agents and projects. New reviews arrive as Pending and only become public once approved.',
      ar: 'تقييمات العملاء للعقارات والوكلاء والمشاريع. تصل التقييمات الجديدة بحالة «قيد الانتظار» ولا تُنشر إلا بعد الموافقة.',
    },
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return { status: { equals: 'approved' } } as any
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'customer') {
        return {
          or: [{ status: { equals: 'approved' } }, { customer: { equals: user.id } }],
        } as any
      }
      if (user.role === 'agent') {
        return {
          or: [{ status: { equals: 'approved' } }, { agent: { equals: user.id } }],
        } as any
      }
      return { status: { equals: 'approved' } } as any
    },
    create: isAuthenticated,
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'customer') {
        return { and: [{ customer: { equals: user.id } }, { status: { equals: 'pending' } }] } as any
      }
      return false
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin') return true
      if (user.role === 'customer') {
        return { and: [{ customer: { equals: user.id } }, { status: { equals: 'pending' } }] } as any
      }
      return false
    },
  },
  hooks: {
    beforeValidate: [normalizeReviewTarget, enforceReviewRules],
    beforeChange: [stampReviewModeration],
    afterChange: [syncRatingSummaryAfterChange],
    afterDelete: [syncRatingSummaryAfterDelete],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'targetType',
          type: 'select',
          required: true,
          index: true,
          label: { en: 'Target type', ar: 'نوع الهدف' },
          options: [
            { label: { en: 'Property', ar: 'عقار' }, value: 'property' },
            { label: { en: 'Agent', ar: 'وكيل' }, value: 'agent' },
            { label: { en: 'Project', ar: 'مشروع' }, value: 'project' },
          ],
          admin: {
            width: '25%',
            readOnly: true,
            description: {
              en: 'Derived from whichever target field you fill in below.',
              ar: 'يُشتق من حقل الهدف الذي تقوم بتعبئته أدناه.',
            },
          },
        },
        {
          name: 'property',
          type: 'relationship',
          relationTo: 'properties',
          index: true,
          label: { en: 'Property', ar: 'العقار' },
          admin: { width: '25%', condition: (data) => (data as any)?.targetType !== 'agent' && (data as any)?.targetType !== 'project' },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'agent',
          type: 'relationship',
          relationTo: 'users',
          index: true,
          filterOptions: { role: { equals: 'agent' } },
          label: { en: 'Agent', ar: 'الوكيل' },
          admin: { width: '25%', condition: (data) => (data as any)?.targetType === 'agent' },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'project',
          type: 'relationship',
          relationTo: 'projects',
          index: true,
          label: { en: 'Project', ar: 'المشروع' },
          admin: { width: '25%', condition: (data) => (data as any)?.targetType === 'project' },
          access: { update: fieldAdminOnly },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'customer',
          type: 'relationship',
          relationTo: 'users',
          required: true,
          index: true,
          label: { en: 'Customer', ar: 'العميل' },
          admin: { width: '50%', readOnly: true },
          access: { update: fieldAdminOnly },
        },
        {
          name: 'overall',
          type: 'number',
          required: true,
          index: true,
          min: 1,
          max: 5,
          label: { en: 'Overall rating', ar: 'التقييم العام' },
          admin: {
            width: '50%',
            description: { en: '1 = poor, 5 = excellent.', ar: '١ = ضعيف، ٥ = ممتاز.' },
          },
        },
      ],
    },
    {
      name: 'title',
      type: 'text',
      maxLength: 120,
      label: { en: 'Headline', ar: 'العنوان' },
      admin: {
        description: { en: 'Short summary line, e.g. "Great location, slightly overpriced".', ar: 'سطر ملخص قصير، مثل «موقع رائع، سعره مرتفع قليلاً».' },
      },
    },
    {
      name: 'comment',
      type: 'textarea',
      required: true,
      maxLength: 1000,
      minLength: 20,
      label: { en: 'Review', ar: 'التقييم' },
      admin: {
        description: { en: '20–1000 characters. Profanity, personal data and links will be rejected during moderation.', ar: 'من ٢٠ إلى ١٠٠٠ حرف. يُرفض أثناء المراجعة أي محتوى مسيء أو بيانات شخصية أو روابط.' },
      },
    },
    {
      name: 'propertyCriteria',
      type: 'group',
      label: { en: 'Property criteria', ar: 'معايير العقار' },
      admin: { condition: (data) => (data as any)?.targetType === 'property' },
      fields: [
        {
          type: 'row',
          fields: [
            score('value', 'Value for money', 'القيمة مقابل السعر'),
            score('location', 'Location', 'الموقع'),
          ],
        },
        {
          type: 'row',
          fields: [
            score('condition', 'Condition', 'الحالة'),
            score('accuracy', 'Listing accuracy', 'دقة الإعلان'),
          ],
        },
      ],
    },
    {
      name: 'agentCriteria',
      type: 'group',
      label: { en: 'Agent criteria', ar: 'معايير الوكيل' },
      admin: { condition: (data) => (data as any)?.targetType === 'agent' },
      fields: [
        {
          type: 'row',
          fields: [
            score('responsiveness', 'Responsiveness', 'سرعة الاستجابة'),
            score('knowledge', 'Market knowledge', 'المعرفة بالسوق'),
          ],
        },
        {
          type: 'row',
          fields: [score('professionalism', 'Professionalism', 'الاحترافية')],
        },
      ],
    },
    {
      name: 'projectCriteria',
      type: 'group',
      label: { en: 'Project criteria', ar: 'معايير المشروع' },
      admin: { condition: (data) => (data as any)?.targetType === 'project' },
      fields: [
        {
          type: 'row',
          fields: [
            score('value', 'Value for money', 'القيمة مقابل السعر'),
            score('amenities', 'Amenities', 'المرافق'),
          ],
        },
        {
          type: 'row',
          fields: [
            score('constructionQuality', 'Construction quality', 'جودة البناء'),
            score('location', 'Location', 'الموقع'),
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          required: true,
          index: true,
          defaultValue: 'pending',
          label: { en: 'Status', ar: 'الحالة' },
          options: [
            { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
            { label: { en: 'Approved', ar: 'مُعتمد' }, value: 'approved' },
            { label: { en: 'Rejected', ar: 'مرفوض' }, value: 'rejected' },
            { label: { en: 'Flagged', ar: 'مُعلّم' }, value: 'flagged' },
          ],
          access: { update: fieldAdminOnly },
          admin: {
            width: '50%',
            description: {
              en: 'Only approved reviews are public and counted in the average.',
              ar: 'التقييمات المعتمدة فقط هي العامة والمحتسبة في المتوسط.',
            },
          },
        },
        {
          name: 'verifiedInteraction',
          type: 'checkbox',
          defaultValue: false,
          label: { en: 'Verified interaction', ar: 'تفاعل موثّق' },
          admin: { width: '50%', readOnly: true },
          access: { update: fieldAdminOnly },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'sourceViewing', type: 'relationship', relationTo: 'viewing-requests', label: { en: 'Source viewing', ar: 'المعاينة المصدر' }, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
        { name: 'sourceEnquiry', type: 'relationship', relationTo: 'enquiries', label: { en: 'Source enquiry', ar: 'الاستفسار المصدر' }, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
      ],
    },
    {
      type: 'collapsible',
      label: { en: 'Moderation', ar: 'المراجعة' },
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'moderatedBy', type: 'relationship', relationTo: 'users', label: { en: 'Moderated by', ar: 'راجعه' }, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
            { name: 'moderatedAt', type: 'date', label: { en: 'Moderated at', ar: 'تاريخ المراجعة' }, admin: { width: '50%', readOnly: true }, access: { update: fieldAdminOnly } },
          ],
        },
        {
          name: 'moderationNote',
          type: 'textarea',
          label: { en: 'Moderation note (internal)', ar: 'ملاحظة المراجعة (داخلية)' },
          access: { read: fieldAdminOnly, update: fieldAdminOnly },
          admin: {
            description: {
              en: 'Never shown publicly. Record why a review was rejected or flagged.',
              ar: 'لا تُعرض علناً أبداً. سجّل سبب رفض التقييم أو تعليمه.',
            },
          },
        },
      ],
    },
  ],
}
