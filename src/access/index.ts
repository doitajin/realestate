import type { Access, FieldAccess } from 'payload'

export type Role = 'customer' | 'agent' | 'admin' | 'super_admin'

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
 * Users can read their own record; admins/super admins can read all.
 */
export const readOwnOrAdmin: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { id: { equals: user.id } }
}

/**
 * Users can update themselves; admins/super admins can update anyone.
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

export const deleteSuperAdminOnly: Access = ({ req: { user } }) => user?.role === 'super_admin'

/** Field-level: only internal staff can see the field. */
export const fieldInternalOnly: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')

/** Field-level: only admins see the field. */
export const fieldAdminOnly: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

/** Field-level: only super_admin may assign the super_admin role (create or update).
 *  admin/super_admin may assign any other role. Scripts/seeds (no user) pass through. */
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
