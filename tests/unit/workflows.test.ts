import { describe, expect, it, vi } from 'vitest'
import type { CollectionConfig, Field } from 'payload'

// Do not load Payload config, database adapters, or notification transports.
vi.mock('@/lib/format', () => ({ slugify: vi.fn(), generateReference: vi.fn() }))
vi.mock('@/lib/notify', () => ({ notifyUser: vi.fn() }))
vi.mock('@/lib/notifyContext', () => ({
  resolvePropertyTitle: vi.fn(), resolveUserName: vi.fn(), formatNotificationDate: vi.fn(),
}))
vi.mock('@/lib/savedSearch', () => ({ localizedValue: vi.fn() }))
vi.mock('@payloadcms/richtext-lexical', () => ({ lexicalEditor: vi.fn() }))
vi.mock('@ai-stack/payloadcms', () => ({ PayloadAiPluginLexicalEditorFeature: vi.fn() }))
vi.mock('@/hooks/qdrant.hooks', () => ({ syncPropertyToQdrant: vi.fn() }))
vi.mock('@/hooks/savedSearchAlerts', () => ({ notifySavedSearchMatches: vi.fn() }))
vi.mock('@/hooks/project.hooks', () => ({
  generateProjectSlug: vi.fn(), setProjectReferenceAndDates: vi.fn(), enforceProjectStatusTransition: vi.fn(),
}))
vi.mock('@/lib/audit', () => ({ writeAudit: vi.fn() }))
vi.mock('@/lib/richtext', () => ({ coerceRichText: vi.fn() }))
vi.mock('@/lib/reviewFields', () => ({ ratingSummaryField: vi.fn(() => ({ name: 'ratingSummary', type: 'json' })) }))
vi.mock('@/lib/reviewShared', () => ({ REVIEW_CRITERIA: { property: [], project: [] } }))

import { AgentApplications } from '@/collections/AgentApplications'
import { Enquiries } from '@/collections/Enquiries'
import { ViewingRequests } from '@/collections/ViewingRequests'
import { Properties } from '@/collections/Properties'
import { Projects } from '@/collections/Projects'
import { Developers } from '@/collections/Developers'
import { Agents } from '@/collections/Agents'
import { applyPropertyDefaults, syncPrimaryAgent } from '@/hooks/property.hooks'

function fieldNamed(fields: Field[], name: string): any {
  for (const field of fields) {
    if ('name' in field && field.name === name) return field
    const children = 'tabs' in field
      ? field.tabs.flatMap((tab) => tab.fields)
      : 'fields' in field ? field.fields : []
    const found = fieldNamed(children, name)
    if (found) return found
  }
}

const applicant = { id: 12, role: 'agent', status: 'pending', email: 'applicant@example.test' }
function applicationFixture(overrides: Record<string, unknown> = {}) {
  const userLookup = vi.fn().mockResolvedValue({ ...applicant })
  const payload = {
    findByID: vi.fn().mockImplementation(async ({ collection }) => collection === 'agent-applications' ? { ...doc } : userLookup()),
    find: vi.fn().mockResolvedValue({ docs: [] }),
    update: vi.fn().mockImplementation(async ({ data }) => ({ ...applicant, ...data })),
    create: vi.fn().mockImplementation(async ({ data }) => ({ id: 12, ...data })),
  }
  const req = { payload, user: { id: 99, role: 'admin' }, payloadAPI: 'REST' }
  const doc = {
    id: 8, email: applicant.email, fullName: 'Applicant',
    status: 'approved', submittedBy: applicant.id, ...overrides,
  }
  const persist = vi.fn()
  const run = async (responseDoc = doc) => {
    const previousDoc = { ...doc, status: 'pending' }
    const data = { status: doc.status }
    await AgentApplications.hooks!.beforeChange![0]({ operation: 'update', data, originalDoc: previousDoc, req } as any)
    persist()
    return AgentApplications.hooks!.afterChange![0]({
      operation: 'update', data, doc: responseDoc, previousDoc, req,
    } as any)
  }
  return { payload, req, doc, run, userLookup, persist }
}

describe('agent application moderation', () => {
  it.each([false, true])('rejects bulk updates before any document processing with overrideAccess=%s', async (overrideAccess) => {
    const processDocuments = vi.fn()
    const runBulk = async () => {
      const args = { where: { status: { equals: 'pending' } }, data: { status: 'approved' }, overrideAccess }
      await AgentApplications.hooks!.beforeOperation![0]({ operation: 'update', args } as any)
      processDocuments()
    }
    await expect(runBulk()).rejects.toThrow('individually by ID')
    expect(processDocuments).not.toHaveBeenCalled()
    expect(AgentApplications.disableBulkEdit).toBe(true)
  })

  it('allows individual moderation and internal binding updates', async () => {
    for (const data of [{ status: 'approved' }, { submittedBy: 12 }]) {
      const args = { id: 8, data, overrideAccess: true }
      expect(await AgentApplications.hooks!.beforeOperation![0]({ operation: 'update', args } as any)).toBe(args)
    }
  })

  it('permits rejection when the submitted email differs from the authenticated applicant', async () => {
    const { run, payload, persist } = applicationFixture({ status: 'rejected', email: 'different@example.test' })
    await run()
    expect(persist).toHaveBeenCalledOnce()
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.find).not.toHaveBeenCalled()
    expect(payload.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      collection: 'notifications', data: expect.objectContaining({ user: 12 }),
    }))
  })

  it.each([
    { id: 8, status: 'approved' },
    { id: 8, fullName: 'Applicant' },
    { id: 8 },
  ])('processes approval from stored data without expanding projected response %j', async (projection) => {
    const { run, payload, req } = applicationFixture()
    const result = await run(projection as any)
    expect(result).toEqual(projection)
    expect(result).not.toHaveProperty('submittedBy')
    expect(payload.findByID).toHaveBeenCalledWith({
      collection: 'agent-applications', id: 8, depth: 0, overrideAccess: true, req,
    })
    expect(payload.update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      collection: 'users', id: 12, data: { role: 'agent', status: 'active' }, req,
    }))
  })

  it('does not leak a newly generated applicant binding into a projected response', async () => {
    const { run, payload } = applicationFixture({ submittedBy: null })
    expect(await run({ id: 8 } as any)).toEqual({ id: 8 })
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'agent-applications', id: 8, data: { submittedBy: 12 },
    }))
  })

  it('validates the effective email and binding before a partial approval is persisted', async () => {
    const { req, payload } = applicationFixture()
    await expect(AgentApplications.hooks!.beforeChange![0]({
      operation: 'update', req,
      originalDoc: { status: 'pending', submittedBy: 12, email: applicant.email },
      data: { status: 'approved', email: 'replacement@example.test' },
    } as any)).rejects.toThrow('does not match')
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('threads the approval transaction through agent-profile user validation', async () => {
    const req = { payload: { findByID: vi.fn().mockResolvedValue({ ...applicant, status: 'active' }) } }
    await Agents.hooks!.beforeChange![0]({ data: { user: 12 }, operation: 'create', req } as any)
    expect(req.payload.findByID).toHaveBeenCalledExactlyOnceWith({ collection: 'users', id: '12', req })
  })

  it.each(['REST', 'GraphQL'])('rejects injected moderation fields on public %s creation', async (payloadAPI) => {
    const data = { status: 'approved', reviewNotes: 'Injected', submittedBy: 99 }
    const result = await AgentApplications.hooks!.beforeChange![0]({
      data, operation: 'create', req: { payloadAPI, user: null },
    } as any)
    expect(result).toEqual({ status: 'pending', submittedBy: null })
    for (const name of ['status', 'reviewNotes', 'submittedBy']) {
      expect(await fieldNamed(AgentApplications.fields, name).access.create({ req: { user: null } })).toBe(false)
    }
  })

  it('binds generated API submissions to the caller, not a supplied account', async () => {
    const result = await AgentApplications.hooks!.beforeChange![0]({
      data: { submittedBy: 99 }, operation: 'create',
      req: { payloadAPI: 'GraphQL', user: { id: 12, role: 'customer' } },
    } as any)
    expect(result).toEqual({ status: 'pending', submittedBy: 12 })
  })

  it('preserves the trusted registration account binding but still starts pending', async () => {
    const result = await AgentApplications.hooks!.beforeChange![0]({
      data: { submittedBy: 12, status: 'approved' }, operation: 'create',
      req: { payloadAPI: 'local', user: null },
    } as any)
    expect(result).toEqual({ submittedBy: 12, status: 'pending' })
  })

  it('protects account identity and moderation on generated API updates', async () => {
    const req = { user: { id: 12, role: 'agent' } }
    for (const name of ['status', 'reviewNotes', 'submittedBy', 'email']) {
      expect(await fieldNamed(AgentApplications.fields, name).access.update({ req })).toBe(false)
    }
    expect(await fieldNamed(AgentApplications.fields, 'status').access.update({
      req: { user: { role: 'admin' } },
    })).toBe(true)
  })

  it('rejection only notifies the bound applicant; never activates or creates an account', async () => {
    const { payload, req, run } = applicationFixture({ status: 'rejected' })
    await run()
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.find).not.toHaveBeenCalled()
    expect(payload.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      collection: 'notifications', data: expect.objectContaining({ user: 12 }), req,
    }))
  })

  it('unbound rejection never looks up an arbitrary email account', async () => {
    const { payload, run } = applicationFixture({ status: 'rejected', submittedBy: null })
    await run()
    expect(payload.findByID).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ collection: 'agent-applications' }))
    expect(payload.find).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
    expect(payload.update).not.toHaveBeenCalled()
  })

  it.each(['customer', 'agent'])('approval activates the bound eligible %s account', async (role) => {
    const { payload, req, run, userLookup } = applicationFixture({ submittedBy: { id: 12 } })
    userLookup.mockResolvedValue({ ...applicant, role, status: role === 'agent' ? 'pending' : 'active' })
    await run()
    expect(payload.findByID).toHaveBeenCalledWith(expect.objectContaining({ collection: 'users', id: 12, req }))
    expect(payload.update).toHaveBeenCalledExactlyOnceWith({
      collection: 'users', id: 12, data: { role: 'agent', status: 'active' }, overrideAccess: true, req,
    })
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'agents', data: expect.objectContaining({ user: 12 }), req,
    }))
  })

  it.each([
    ['admin', 'active'], ['super_admin', 'active'], ['agent', 'suspended'],
    ['customer', 'disabled'], ['customer', 'pending'],
  ])('does not overwrite an ineligible %s/%s account', async (role, status) => {
    const { payload, run, userLookup, persist } = applicationFixture()
    userLookup.mockResolvedValue({ ...applicant, role, status })
    await expect(run()).rejects.toThrow('not eligible')
    expect(persist).not.toHaveBeenCalled()
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('does not promote a different email account even with a recorded binding', async () => {
    const { payload, run, persist } = applicationFixture({ email: 'other@example.test' })
    await expect(run()).rejects.toThrow('does not match')
    expect(persist).not.toHaveBeenCalled()
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it.each(['customer', 'admin', 'super_admin', 'agent'])('never promotes an unbound existing %s by email', async (role) => {
    const { payload, run, persist } = applicationFixture({ submittedBy: null })
    payload.find.mockResolvedValue({ docs: [{ ...applicant, role }] })
    await expect(run()).rejects.toThrow('must submit its own')
    expect(persist).not.toHaveBeenCalled()
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('retains legacy new-account approval and records the new binding in the same request', async () => {
    const { payload, req, doc, run } = applicationFixture({ submittedBy: null })
    await run()
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'users', data: expect.objectContaining({ role: 'agent', status: 'active' }), req,
    }))
    expect(payload.update).toHaveBeenCalledWith({
      collection: 'agent-applications', id: 8, data: { submittedBy: 12 }, overrideAccess: true, req,
    })
    expect(doc.submittedBy).toBe(12)
    for (const mock of Object.values(payload)) {
      for (const [options] of mock.mock.calls) expect(options.req).toBe(req)
    }
  })

  it('propagates lookup and activation failures rather than treating them as missing accounts', async () => {
    const missing = applicationFixture({ submittedBy: null })
    missing.payload.find.mockRejectedValue(new Error('lookup failed'))
    await expect(missing.run()).rejects.toThrow('lookup failed')
    expect(missing.payload.create).not.toHaveBeenCalled()
    const update = applicationFixture()
    update.payload.update.mockRejectedValue(new Error('activation failed'))
    await expect(update.run()).rejects.toThrow('activation failed')
    expect(update.payload.create).not.toHaveBeenCalled()
  })

  it('does not duplicate an existing profile during reapproval', async () => {
    const { payload, run } = applicationFixture()
    payload.find.mockResolvedValue({ docs: [{ id: 4 }] })
    await run()
    expect(payload.create.mock.calls.map(([options]) => options.collection)).toEqual(['notifications'])
  })

  it('uses schema-valid notification text and propagates failures in the shared transaction', async () => {
    const { payload, run } = applicationFixture({ status: 'rejected' })
    payload.create.mockRejectedValue(new Error('notification failed'))
    await expect(run()).rejects.toThrow('notification failed')
    const options = payload.create.mock.calls[0][0]
    expect(typeof options.data.title).toBe('string')
    expect(typeof options.data.message).toBe('string')
    expect(options.locale).toBe('en')
  })

  it.each(['create', 'update'])('ignores %s without a moderation transition', async (operation) => {
    const { payload, req, doc } = applicationFixture()
    await AgentApplications.hooks!.afterChange![0]({ operation, req, data: doc, doc, previousDoc: doc } as any)
    for (const method of Object.values(payload)) expect(method).not.toHaveBeenCalled()
  })
})

describe('property partial updates', () => {
  it('applies missing creation defaults', async () => {
    expect(await applyPropertyDefaults({ operation: 'create', data: {} })).toEqual({
      status: 'draft', publicationStatus: 'draft', verificationStatus: 'unverified', currency: 'OMR', featured: false,
    })
  })

  it('preserves explicit permitted creation values', async () => {
    const data = { status: 'published', publicationStatus: 'published', verificationStatus: 'verified', currency: 'USD', featured: true }
    expect(await applyPropertyDefaults({ operation: 'create', data: { ...data } })).toEqual(data)
  })

  it.each([{ price: 123 }, { ratingSummary: { average: 4.5, count: 2 } }])('does not inject defaults into partial update %j', async (data) => {
    const originalDoc = { status: 'published', publicationStatus: 'published', verificationStatus: 'verified', currency: 'USD', featured: true }
    const result = await applyPropertyDefaults({ operation: 'update', data: { ...data }, originalDoc })
    expect(result).toEqual(data)
    expect({ ...originalDoc, ...result }).toMatchObject(originalDoc)
  })

  it('does not synchronize an omitted assignment array on partial updates', async () => {
    const data = { price: 123 }
    expect(await syncPrimaryAgent({ data: { ...data }, originalDoc: { assignedAgent: 12 } })).toEqual(data)
  })

  it('preserves intentional primary-agent reassignments', async () => {
    const data = { agentAssignments: [{ agent: { id: 22 }, assignmentType: 'primary' }] }
    expect(await syncPrimaryAgent({ data, originalDoc: { assignedAgent: 12 } })).toMatchObject({ assignedAgent: 22 })
  })
})

describe.each([Enquiries, ViewingRequests])('$slug ownership', (collection: CollectionConfig) => {
  const hook = collection.hooks!.beforeChange![0]

  it('defaults customer only on authenticated creation', async () => {
    const result = await hook({ data: {}, operation: 'create', req: { user: { id: 12 } } } as any)
    expect(result).toEqual({ customer: 12 })
  })

  it.each([12, null])('preserves an explicitly permitted customer value %s on creation', async (customer) => {
    const result = await hook({ data: { customer }, operation: 'create', req: { user: { id: 99 } } } as any)
    expect(result).toEqual({ customer })
  })

  it.each(['agent', 'admin', 'super_admin'])('preserves original customer and agent on partial %s updates', async (role) => {
    const originalDoc = { customer: 12, assignedAgent: 20 }
    const data = { status: 'completed' }
    const result = await hook({ data: { ...data }, originalDoc, operation: 'update', req: { user: { id: 99, role } } } as any)
    expect(result).toEqual(data)
    expect({ ...originalDoc, ...result }).toMatchObject(originalDoc)
  })

  it('does not turn an unowned guest record into an agent-owned record', async () => {
    const result = await hook({ data: {}, originalDoc: { customer: null }, operation: 'update', req: { user: { id: 99, role: 'agent' } } } as any)
    expect(result).toEqual({})
  })

  it('limits explicit ownership changes to admins while allowing staff agent reassignment', async () => {
    for (const role of ['customer', 'agent', 'admin', 'super_admin']) {
      const req = { user: { id: 99, role } }
      expect(await fieldNamed(collection.fields, 'customer').access.update({ req })).toBe(['admin', 'super_admin'].includes(role))
      expect(await fieldNamed(collection.fields, 'assignedAgent').access.update({ req })).toBe(role !== 'customer')
    }
    const data = { customer: 22, assignedAgent: 30 }
    expect(await hook({ data, operation: 'update', req: { user: { id: 99, role: 'admin' } } } as any)).toEqual(data)
  })
})

describe.each([Properties, Projects, Developers])('$slug agent assignment', (collection: CollectionConfig) => {
  const hook = collection.hooks!.beforeChange![collection === Properties ? 3 : 0]

  it('defaults assignment only on create', async () => {
    const req = { user: { id: 99, role: 'admin' } }
    expect(await hook({ data: {}, operation: 'create', req } as any)).toEqual({ assignedAgent: 99 })
    expect(await hook({ data: {}, originalDoc: { assignedAgent: 12 }, operation: 'update', req } as any)).toEqual({})
    expect(await hook({ data: {}, originalDoc: { assignedAgent: null }, operation: 'update', req } as any)).toEqual({})
  })

  it.each([22, null])('preserves intentional assignment or clearing (%s)', async (assignedAgent) => {
    const data = { assignedAgent }
    expect(await hook({ data, operation: 'update', req: { user: { id: 99, role: 'admin' } } } as any)).toEqual(data)
  })

  it('keeps all collection hooks from reassigning an omitted agent during updates', async () => {
    const originalDoc = { assignedAgent: 12, reference: 'EXISTING' }
    let data: Record<string, unknown> = { price: 123 }
    for (const beforeChange of collection.hooks!.beforeChange!) {
      data = await beforeChange({ data, originalDoc, operation: 'update', req: { user: { id: 99, role: 'admin' } } } as any) ?? data
    }
    expect({ ...originalDoc, ...data }).toMatchObject({ assignedAgent: 12 })
  })
})
