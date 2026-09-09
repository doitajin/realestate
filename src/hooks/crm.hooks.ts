import { generateReference } from '@/lib/format'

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
