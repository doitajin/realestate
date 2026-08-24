import type { CollectionConfig } from 'payload'
import { isPublic, permRead, permUpdate, deleteSuperAdminOnly, fieldAdminOnly } from '@/access'

const randomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$'
  let out = ''
  for (let i = 0; i < 16; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

const afterChange = async ({ doc, req, previousDoc }: any) => {
  // Only act when an admin moves the application into a terminal state.
  // Guard against re-processing using the PRE-update snapshot (previousDoc):
  // once an application has been approved/rejected it should not re-trigger.
  const changedTo = doc.status !== previousDoc?.status
  if (!changedTo) return doc
  if (previousDoc?.processedAt) return doc

  const payload = req.payload
  const isApproved = doc.status === 'approved'
  const isRejected = doc.status === 'rejected'
  if (!isApproved && !isRejected) return doc

  try {
    // Find or create the user account for this applicant.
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
      // Always ensure the approved applicant is an active agent. This covers both
      // the self-registration flow (user already exists as role:agent, status:pending)
      // and the legacy flow where an admin approves an email-only application.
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
          role: 'agent',
          status: 'active',
          phone: doc.phone || '',
        },
        overrideAccess: true,
      })
    }

    if (isApproved) {
      // Create the agents profile, linking to the user.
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
          title: 'Your agent application was approved',
          message: 'Welcome to the agent network! You can now log in and manage listings.',
          type: 'system',
          link: '/dashboard',
        },
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'notifications',
        data: {
          user: userDoc.id,
          title: 'Your agent application was not approved',
          message: doc.reviewNotes
            ? `Reason: ${doc.reviewNotes}`
            : 'Unfortunately your application did not meet our current requirements.',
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
  admin: {
    useAsTitle: 'fullName',
    group: 'CRM & Leads',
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
          label: 'Applicant',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'fullName', type: 'text', required: true, admin: { width: '50%' } },
                { name: 'email', type: 'email', required: true, index: true, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', admin: { width: '50%' } },
                { name: 'agency', type: 'text', label: 'Agency / brokerage', admin: { width: '50%' } },
              ],
            },
            { name: 'photo', type: 'upload', relationTo: 'media', label: 'Profile photo' },
            { name: 'location', type: 'text', label: 'Primary area of operation' },
          ],
        },
        {
          label: 'Experience',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'licenseNumber', type: 'text', label: 'Real estate license number', admin: { width: '50%' } },
                { name: 'experienceYears', type: 'number', label: 'Years of experience', min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'bio', type: 'textarea', label: 'About you' },
          ],
        },
        {
          label: 'Review',
          fields: [
            { name: 'status', type: 'select',
              options: [
                { label: 'Pending', value: 'pending' },
                { label: 'Approved', value: 'approved' },
                { label: 'Rejected', value: 'rejected' },
              ],
              defaultValue: 'pending',
              required: true,
              index: true,
              access: { update: fieldAdminOnly } },
            { name: 'reviewNotes', type: 'textarea', label: 'Review notes (internal)',
              access: { update: fieldAdminOnly, read: fieldAdminOnly } },
            { name: 'agreeToTerms', type: 'checkbox', required: true,
              label: 'I agree to the agent terms and code of conduct',
              access: { update: fieldAdminOnly } },
            { name: 'submittedBy', type: 'relationship', relationTo: 'users', label: 'Submitted by' },
          ],
        },
      ],
    },
  ],
}
