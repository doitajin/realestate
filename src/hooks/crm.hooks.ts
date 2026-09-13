import { generateReference } from '@/lib/format'
import { t } from '@/i18n'

/**
 * Resolve the caller's preferred language for localized error messages,
 * matching the convention used by `Users.beforeLogin`.
 */
export const langOf = (user: any): 'en' | 'ar' =>
  user?.preferredLanguage === 'ar' ? 'ar' : 'en'

export const setEnquiryReference = async ({ data, originalDoc, req }: any) => {
  if (!originalDoc?.reference && !data.reference) {
    const { totalDocs } = await req.payload.count({ collection: 'enquiries' })
    data.reference = generateReference('LEAD', (totalDocs || 0) + 1)
  }
  return data
}

export const setViewingReference = async ({ data, originalDoc, req }: any) => {
  if (!originalDoc?.reference && !data.reference) {
    const { totalDocs } = await req.payload.count({ collection: 'viewing-requests' })
    data.reference = generateReference('VIEW', (totalDocs || 0) + 1)
  }
  return data
}

/**
 * Enforce that an agent may only attach a CRM record (activity / follow-up) to
 * a lead assigned to them. Runs on every creation path — including the Payload
 * Admin UI — so the `/api/agent/*` handlers are not the only gate.
 *
 * Admins and super admins may attach to any lead. A record with no `lead`
 * (e.g. an admin reminder) is allowed.
 */
export const enforceAgentLeadScope = async ({ req, data, operation }: any) => {
  if (operation !== 'create') return data
  const user = req?.user
  if (!user) throw new Error(t('crm.authRequired'))
  const lang = langOf(user)
  if (user.role === 'super_admin' || user.role === 'admin') return data
  if (user.role !== 'agent') throw new Error(t('crm.agentOnly', lang))
  const leadId = data?.lead
  if (leadId === undefined || leadId === null) return data

  const { totalDocs } = await req.payload.find({
    collection: 'enquiries',
    where: {
      and: [
        { id: { equals: Number(leadId) } },
        { assignedAgent: { equals: user.id } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!totalDocs) throw new Error(t('crm.leadNotFound', lang))
  return data
}