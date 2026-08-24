import type { Access, FieldAccess } from 'payload'

export type Role = 'customer' | 'agent' | 'admin' | 'super_admin'

/** Dynamic but code-driven feature gating instead of database plugin queries. */
export const permRead = (feature: string): Access => {
  return ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true

    if (user.role === 'agent') {
      const agentAllowed = new Set([
        'properties',
        'projects',
        'developers',
        'enquiries',
        'viewings',
        'lead-activities',
        'follow-ups',
        'media',
        'notifications',
        'agent-applications',
        'users',
        'customers',
        'locations',
        'amenities',
        'features',
        'property-types',
        'property-subtypes',
        'feature-categories',
        'amenity-categories',
        'document-types',
        'utilities',
        'property-custom-fields',
        'agents',
      ])
      return agentAllowed.has(feature)
    }

    if (user.role === 'customer') {
      const customerAllowed = new Set([
        'properties',
        'projects',
        'developers',
        'enquiries',
        'viewings',
        'notifications',
        'favorites',
        'saved-searches',
        'users',
      ])
      return customerAllowed.has(feature)
    }

    return false
  }
}

export const permCreate = (feature: string): Access => {
  return ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true

    if (user.role === 'agent') {
      const agentAllowed = new Set([
        'properties',
        'projects',
        'developers',
        'enquiries',
        'viewings',
        'lead-activities',
        'follow-ups',
        'media',
        'notifications',
        'agent-applications',
        'locations',
        'amenities',
        'features',
        'property-types',
        'property-subtypes',
        'feature-categories',
        'amenity-categories',
        'document-types',
        'utilities',
        'property-custom-fields',
        'agents',
      ])
      return agentAllowed.has(feature)
    }

    if (user.role === 'customer') {
      const customerAllowed = new Set(['enquiries', 'viewings', 'notifications'])
      return customerAllowed.has(feature)
    }

    return false
  }
}

export const permUpdate = (feature: string): Access => {
  return ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true

    if (user.role === 'agent') {
      const agentAllowed = new Set([
        'properties',
        'projects',
        'developers',
        'enquiries',
        'viewings',
        'lead-activities',
        'follow-ups',
        'media',
        'notifications',
        'agent-applications',
        'locations',
        'amenities',
        'features',
        'property-types',
        'property-subtypes',
        'feature-categories',
        'amenity-categories',
        'document-types',
        'utilities',
        'property-custom-fields',
        'agents',
      ])
      return agentAllowed.has(feature)
    }

    if (user.role === 'customer') {
      const customerAllowed = new Set(['enquiries', 'viewings', 'notifications', 'favorites', 'saved-searches'])
      return customerAllowed.has(feature)
    }

    return false
  }
}

export const permDelete = (feature: string): Access => ({ req: { user } }) =>
  !!user && user.role === 'super_admin'

/* ----- Legacy role helpers retained for inline/field use (composed below) ----- */

export const isSuperAdmin: Access = ({ req: { user } }) => user?.role === 'super_admin'

export const isAdmin: Access = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

export const isAdminOrAgent: Access = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')

export const isAuthenticated: Access = ({ req: { user } }) => !!user

export const isCustomer: Access = ({ req: { user } }) => user?.role === 'customer'

/**
 * Public read: anyone can read. Collections containing public content
 * (properties, locations, projects, developers, amenities) use this for the
 * public API while field-level access hides internal data.
 */
export const isPublic: Access = () => true

/** Anyone who is not authenticated. */
export const isGuest: Access = ({ req: { user } }) => !user

/**
 * Read: admins/super admins (via users.read permission) see all; others see only
 * their own record. Preserves prior row-level "own" behaviour.
 */
export const readOwnOrAdmin: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { id: { equals: user.id } }
}

/**
 * Update: admins/super admins can update anyone; customers can update themselves.
 */
export const updateOwnOrAdmin: Access = ({ req: { user }, id }) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return user.id === id
}

export const createByAdmin: Access = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

export const readAdminOnly: Access = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

/** Delete: only super admins (code-driven). */
export const deleteSuperAdminOnly: Access = ({ req: { user } }) =>
  !!user && user.role === 'super_admin'

/** Field-level: only internal staff can see the field. */
export const fieldInternalOnly: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')

/** Field-level: only admins see the field. */
export const fieldAdminOnly: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

/**
 * Field-level: only super_admin may assign the super_admin role (create or update).
 * admin/super_admin may assign any other role. Scripts/seeds (no user) pass through.
 */
export const canAssignRole: FieldAccess = ({ req, data }) => {
  const user = req.user
  if (!user) return true
  if (data?.role === 'super_admin') return user.role === 'super_admin'
  return user.role === 'super_admin' || user.role === 'admin'
}

/** Field-level: only admins/agents can write the field. */
export const fieldWriteAdminOrAgent: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')

/** Field-level: only admins can write the field. */
export const fieldWriteAdmin: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

/**
 * Role scope filter (spec §82–84). Returns a Payload `where` fragment that
 * restricts a collection's rows based on the user's dataScope:
 *  - 'assigned_only' (agent) -> only records where `assignedAgent` = user.id
 *  - otherwise -> unrestricted (handled by caller's role checks)
 * `relationField` is the relationship field on the target collection that
 * points back to the agent (e.g. 'assignedAgent' on properties).
 */
export function getScopeFilter(
  user: { id?: any; role?: string; dataScope?: string } | null | undefined,
  relationField: string,
): Record<string, any> | null {
  if (!user) return null
  if (user.dataScope === 'assigned_only' && user.role === 'agent') {
    return { [relationField]: { equals: user.id } }
  }
  return null
}

/**
 * Row-scoped WRITE access for CRM records owned by a customer (or, for agents,
 * also records they are assigned to). Replaces the flat `permUpdate` booleans
 * on customer-owned collections so a user cannot edit another tenant's row via
 * the collection / REST API. Admins & super admins keep full access.
 */
export const crmWrite =
  (ownerField: 'customer' | 'user' = 'customer'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true
    if (user.role === 'agent') {
      return {
        or: [{ assignedAgent: { equals: user.id } }, { [ownerField]: { equals: user.id } }],
      } as any
    }
    if (user.role === 'customer') {
      return { [ownerField]: { equals: user.id } } as any
    }
    return false
  }

/** Row-scoped WRITE/DELETE access limited to the owner (customer) only. */
export const ownWrite =
  (ownerField: 'customer' | 'user'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true
    if (user.role === 'customer') return { [ownerField]: { equals: user.id } } as any
    return false
  }

/** Row-scoped WRITE access limited to the agent who uploaded the media. */
export const uploadedByWrite: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { uploadedBy: { equals: user.id } } as any
  return false
}

/**
 * Media read: anonymous (public frontend) and staff see everything; an agent
 * in the admin panel only sees media they uploaded. Keeps the public image
 * API working while scoping the admin Media list to the uploader.
 */
export const mediaRead: Access = ({ req: { user } }) => {
  if (!user) return true
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { uploadedBy: { equals: user.id } } as any
  return false
}

/**
 * LIST read for agent-owned catalog records (properties, projects). An agent
 * sees records assigned to them PLUS unassigned ("common") records, but never
 * another agent's records. Admins/super admins see all; anonymous (public
 * frontend) pass through to the caller's published filter.
 */
export const assignedOrCommonRead =
  (relationField: string): Access =>
  ({ req: { user } }) => {
    if (!user) return true
    if (user.role === 'super_admin' || user.role === 'admin') return true
    if (user.role === 'agent') {
      return {
        or: [{ [relationField]: { equals: user.id } }, { [relationField]: { exists: false } }],
      } as any
    }
    return false
  }

/**
 * WRITE access matching `assignedOrCommonRead`: agents may edit their own
 * records and unassigned common records, but not another agent's.
 */
export const assignedOrCommonWrite =
  (relationField: string): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (user.role === 'super_admin' || user.role === 'admin') return true
    if (user.role === 'agent') {
      return {
        or: [{ [relationField]: { equals: user.id } }, { [relationField]: { exists: false } }],
      } as any
    }
    return false
  }
