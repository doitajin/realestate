import { randomBytes } from 'node:crypto'
import type { CollectionAfterChangeHook, CollectionConfig, PayloadRequest } from 'payload'
import type { AgentApplication } from '@/payload-types'
import { isPublic, permRead, permUpdate, deleteSuperAdminOnly, fieldAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { tBoth } from '@/i18n'
import { notifyUser } from '@/lib/notify'

const validateApproval = async (doc: Pick<AgentApplication, 'email' | 'submittedBy'>, req: PayloadRequest) => {
  const applicantId = typeof doc.submittedBy === 'object' ? doc.submittedBy?.id : doc.submittedBy
  const userDoc = applicantId
    ? await req.payload.findByID({
        collection: 'users', id: applicantId, depth: 0, overrideAccess: true, req,
      })
    : null

  // Email alone is not proof that an application belongs to an existing account.
  if (userDoc && userDoc.email.trim().toLowerCase() !== doc.email.trim().toLowerCase()) {
    throw new Error('The application email does not match the applicant account.')
  }
  if (userDoc) {
    const eligible =
      (userDoc.role === 'agent' && ['pending', 'active'].includes(userDoc.status ?? '')) ||
      (userDoc.role === 'customer' && userDoc.status === 'active')
    if (!eligible) throw new Error('The applicant account is not eligible for agent approval.')
  } else {
    const existing = await req.payload.find({
      collection: 'users',
      where: { email: { equals: doc.email.trim().toLowerCase() } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (existing.docs.length) {
      throw new Error('An existing account must submit its own agent application.')
    }
  }
  return userDoc
}

const afterChange: CollectionAfterChangeHook = async ({ doc: responseDoc, data, req, previousDoc, operation }) => {
  if (operation !== 'update' || !data.status || data.status === previousDoc?.status) return responseDoc
  if (data.status !== 'approved' && data.status !== 'rejected') return responseDoc

  const payload = req.payload
  // Payload applies response select before afterChange. Never process the projected response.
  const doc = await payload.findByID({
    collection: 'agent-applications', id: previousDoc.id, depth: 0, overrideAccess: true, req,
  })
  const isApproved = doc.status === 'approved'
  const applicantId = typeof doc.submittedBy === 'object' ? doc.submittedBy?.id : doc.submittedBy
  let userDoc = isApproved
    ? await validateApproval(doc, req)
    : applicantId
      ? await payload.findByID({ collection: 'users', id: applicantId, depth: 0, overrideAccess: true, req })
      : null

  if (isApproved) {
    if (userDoc) {
      if (userDoc.role !== 'agent' || userDoc.status !== 'active') {
        userDoc = await payload.update({
          collection: 'users',
          id: userDoc.id,
          data: { role: 'agent', status: 'active' },
          overrideAccess: true,
          req,
        })
      }
    } else {
      userDoc = await payload.create({
        collection: 'users',
        data: {
          name: doc.fullName,
          email: doc.email,
          password: randomBytes(32).toString('base64url'),
          preferredLanguage: 'en',
          role: 'agent',
          status: 'active',
          phone: doc.phone || '',
        },
        overrideAccess: true,
        req,
      })
      await payload.update({
        collection: 'agent-applications',
        id: doc.id,
        data: { submittedBy: userDoc.id },
        overrideAccess: true,
        req,
      })
      if ('submittedBy' in responseDoc) responseDoc.submittedBy = userDoc.id
    }

    const profile = await payload.find({
      collection: 'agents',
      where: { user: { equals: userDoc.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (!profile.docs.length) {
      await payload.create({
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
        req,
      })
    }
  }

  // Rejection never creates, activates, or changes the role of an account.
  if (!userDoc) return responseDoc
  const bodyKey = isApproved
    ? 'notification.agentApprovedBody'
    : doc.reviewNotes ? 'notification.agentRejectedReason' : 'notification.agentRejectedBody'
  // Routed through `notifyUser` rather than a direct `payload.create`:
  //  - it stores the copy per-locale. A single `locale: lang` write leaves the
  //    other locale reading `null` (`localized + required`, and the fallback
  //    locale has no row to fall back to), so an applicant who switches the
  //    dashboard language sees a blank title.
  //  - it is best-effort, so a notification failure no longer rolls back the
  //    approval itself.
  // No `email`/`phone` is passed on purpose: this has always been an in-app only
  // notification, and `sendEmailChannel` no-ops on a missing address.
  await notifyUser({
    payload,
    req,
    userId: Number(userDoc.id),
    title: tBoth(isApproved ? 'notification.agentApprovedTitle' : 'notification.agentRejectedTitle'),
    message: tBoth(bodyKey, doc.reviewNotes ? { reason: doc.reviewNotes } : {}),
    type: 'system',
    link: '/dashboard',
  })

  return responseDoc
}

export const AgentApplications: CollectionConfig = {
  slug: 'agent-applications',
  disableBulkEdit: true,
  labels: { singular: { en: labels["agent-applications"].labels.singular.en, ar: labels["agent-applications"].labels.singular.ar }, plural: { en: labels["agent-applications"].labels.plural.en, ar: labels["agent-applications"].labels.plural.ar } },
  admin: {
    useAsTitle: 'fullName',
    group: labels['agent-applications'].group,
    defaultColumns: ['fullName', 'email', 'status', 'createdAt'],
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
    read: permRead('agent-applications'),
    create: isPublic,
    update: permUpdate('agent-applications'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeOperation: [({ args, operation }) => {
      // Bulk update catches per-document hook errors and may commit partial processing.
      // Enforce this even for Local API calls that override collection access.
      if (operation === 'update' && (!('id' in args) || !args.id)) {
        throw new Error('Agent applications must be updated individually by ID.')
      }
      return args
    }],
    beforeChange: [async ({ data, operation, req, originalDoc }) => {
      if (operation === 'create') {
        data.status = 'pending'
        delete data.reviewNotes
        // Trusted registration uses the Local API to bind the newly created account.
        // REST/GraphQL callers may only bind themselves, never a supplied user ID.
        if (req.payloadAPI !== 'local') data.submittedBy = req.user?.id ?? null
      } else if (data.status === 'approved' && originalDoc?.status !== 'approved') {
        await validateApproval({ ...originalDoc, ...data }, req)
      }
      return data
    }],
    afterChange: [afterChange],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: labels['agent-applications'].tabs.applicant,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'fullName', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['agent-applications'].fields.fullName },
                { name: 'email', type: 'email', required: true, index: true, access: { update: fieldAdminOnly }, admin: { width: '50%' }, label: labels['agent-applications'].fields.email },
              ],
            },
            {
              type: 'row',
              fields: [
                // Deliberately NOT localized — a phone number is locale-independent.
                // See migrations/20260924_140000_unlocalize_identity_fields.ts.
                { name: 'phone', type: 'text', admin: { width: "50%" }, label: labels['agent-applications'].fields.phone },
                { name: 'agency', type: 'text', localized: true, label: labels['agent-applications'].fields.agency, admin: { width: '50%' } },
              ],
            },
            { name: 'photo', type: 'upload', relationTo: 'media', label: labels['agent-applications'].fields.photo },
            { name: 'location', type: 'text', localized: true, label: labels['agent-applications'].fields.location },
          ],
        },
        {
          label: labels['agent-applications'].tabs.experience,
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
          label: labels['agent-applications'].tabs.review,
          fields: [
            { name: 'status', type: 'select',
              label: labels['agent-applications'].fields.status,
              options: [
                { label: labels['agent-applications'].options['status']['pending'], value: 'pending' },
                { label: labels['agent-applications'].options['status']['approved'], value: 'approved' },
                { label: labels['agent-applications'].options['status']['rejected'], value: 'rejected' },
              ],
              defaultValue: 'pending',
              required: true,
              index: true,
              access: { create: () => false, update: fieldAdminOnly } },
            { name: 'reviewNotes', type: 'textarea', localized: true, label: labels['agent-applications'].fields.reviewNotes,
              access: { create: () => false, update: fieldAdminOnly, read: fieldAdminOnly } },
            { name: 'agreeToTerms', type: 'checkbox', required: true,
              label: labels['agent-applications'].fields.agreeToTerms,
              access: { update: fieldAdminOnly } },
            { name: 'submittedBy', type: 'relationship', relationTo: 'users', access: { create: () => false, update: () => false }, label: labels['agent-applications'].fields.submittedBy },
          ],
        },
      ],
    },
  ],
}




