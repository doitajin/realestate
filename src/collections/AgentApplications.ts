import type { CollectionConfig } from 'payload'
import { isPublic, permRead, permUpdate, deleteSuperAdminOnly, fieldAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { t, tReplace } from '@/i18n'

const randomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$'
  let out = ''
  for (let i = 0; i < 16; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

const afterChange = async ({ doc, req, previousDoc }: any) => {
  const changedTo = doc.status !== previousDoc?.status
  if (!changedTo) return doc
  if (previousDoc?.processedAt) return doc

  const payload = req.payload
  const isApproved = doc.status === 'approved'
  const isRejected = doc.status === 'rejected'
  if (!isApproved && !isRejected) return doc

  try {
    let userDoc: any = null
    const existing = await payload
      .find({
        collection: 'users',
        where: { email: { equals: doc.email } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] as any[] }))

    if (existing.docs.length > 0) {
      userDoc = existing.docs[0]
      if (userDoc.role !== 'agent' || userDoc.status !== 'active') {
        userDoc = await payload.update({
          collection: 'users',
          id: userDoc.id,
          data: { role: 'agent', status: 'active' },
          overrideAccess: true,
        })
      }
    } else {
      userDoc = await payload.create({
        collection: 'users',
        data: {
          name: doc.fullName,
          email: doc.email,
          password: randomPassword(),
          preferredLanguage: doc.preferredLanguage || 'en',
          role: 'agent',
          status: 'active',
          phone: doc.phone || '',
        },
        overrideAccess: true,
      })
    }

    const lang: 'en' | 'ar' = (userDoc as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'

    if (isApproved) {
      await payload
        .create({
          collection: 'agents',
          data: {
            name: doc.fullName,
            user: userDoc.id,
            licenseNumber: doc.licenseNumber || '',
            bio: doc.bio || '',
            phone: doc.phone || '',
            email: doc.email,
          },
          overrideAccess: true,
        })
        .catch(() => null)

      await payload.create({
        collection: 'notifications',
        data: {
          user: userDoc.id,
          title: {
            en: t('notification.agentApprovedTitle', 'en'),
            ar: t('notification.agentApprovedTitle', 'ar'),
          },
          message: {
            en: t('notification.agentApprovedBody', 'en'),
            ar: t('notification.agentApprovedBody', 'ar'),
          },
          type: 'system',
          link: '/dashboard',
        },
        overrideAccess: true,
      })
    } else {
      const bodyKey = doc.reviewNotes
        ? 'notification.agentRejectedReason'
        : 'notification.agentRejectedBody'
      const bodyParams = doc.reviewNotes ? { reason: doc.reviewNotes } : {}
      await payload.create({
        collection: 'notifications',
        data: {
          user: userDoc.id,
          title: {
            en: t('notification.agentRejectedTitle', 'en'),
            ar: t('notification.agentRejectedTitle', 'ar'),
          },
          message: {
            en: tReplace(t(bodyKey, 'en'), bodyParams as Record<string, string>),
            ar: tReplace(t(bodyKey, 'ar'), bodyParams as Record<string, string>),
          },
          type: 'system',
          link: '/dashboard',
        },
        overrideAccess: true,
      })
    }
  } catch {
    // Swallow — the application status change still succeeds; admin can reprocess.
  }

  return doc
}

export const AgentApplications: CollectionConfig = {
  slug: 'agent-applications',
  labels: { singular: { en: labels["agent-applications"].labels.singular.en, ar: labels["agent-applications"].labels.singular.ar }, plural: { en: labels["agent-applications"].labels.plural.en, ar: labels["agent-applications"].labels.plural.ar } },
  admin: {
    useAsTitle: 'fullName',
    group: labels['agent-applications'].group,
    defaultColumns: ['fullName', 'email', 'status', 'createdAt'],
  },
  access: {
    read: permRead('agent-applications'),
    create: isPublic,
    update: permUpdate('agent-applications'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    afterChange: [afterChange],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Applicant', ar: 'المتقدم' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'fullName', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['agent-applications'].fields.fullName },
                { name: 'email', type: 'email', required: true, index: true, admin: { width: '50%' }, label: labels['agent-applications'].fields.email },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', localized: true, admin: { width: "50%" }, label: labels['agent-applications'].fields.phone },
                { name: 'agency', type: 'text', localized: true, label: labels['agent-applications'].fields.agency, admin: { width: '50%' } },
              ],
            },
            { name: 'photo', type: 'upload', relationTo: 'media', label: labels['agent-applications'].fields.photo },
            { name: 'location', type: 'text', localized: true, label: labels['agent-applications'].fields.location },
          ],
        },
        {
          label: { en: 'Experience', ar: 'الخبرة' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'licenseNumber', type: 'text', label: labels['agent-applications'].fields.licenseNumber, admin: { width: '50%' } },
                { name: 'experienceYears', type: 'number', label: labels['agent-applications'].fields.experienceYears, min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'bio', type: 'textarea', localized: true, label: labels['agent-applications'].fields.bio },
          ],
        },
        {
          label: { en: 'Review', ar: 'المراجعة' },
          fields: [
            { name: 'status', type: 'select',
              label: labels['agent-applications'].fields.status,
              options: [
                { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
                { label: { en: 'Approved', ar: 'موافق عليه' }, value: 'approved' },
                { label: { en: 'Rejected', ar: 'مرفوض' }, value: 'rejected' },
              ],
              defaultValue: 'pending',
              required: true,
              index: true,
              access: { update: fieldAdminOnly } },
            { name: 'reviewNotes', type: 'textarea', localized: true, label: labels['agent-applications'].fields.reviewNotes,
              access: { update: fieldAdminOnly, read: fieldAdminOnly } },
            { name: 'agreeToTerms', type: 'checkbox', required: true,
              label: labels['agent-applications'].fields.agreeToTerms,
              access: { update: fieldAdminOnly } },
            { name: 'submittedBy', type: 'relationship', relationTo: 'users', label: labels['agent-applications'].fields.submittedBy },
          ],
        },
      ],
    },
  ],
}




