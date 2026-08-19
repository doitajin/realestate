import type { CollectionConfig } from 'payload'
import {
  readOwnOrAdmin,
  permCreate,
  updateOwnOrAdmin,
  deleteSuperAdminOnly,
  fieldAdminOnly,
  canAssignRole,
} from '@/access'
import { writeAudit } from '@/lib/audit'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7, // 7 days
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  admin: {
    useAsTitle: 'name',
    group: 'System',
  },
  access: {
    read: readOwnOrAdmin,
    create: permCreate('users'),
    update: updateOwnOrAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Super Admin', value: 'super_admin' },
        { label: 'Admin', value: 'admin' },
        { label: 'Agent', value: 'agent' },
        { label: 'Customer', value: 'customer' },
      ],
      defaultValue: 'customer',
      required: true,
      index: true,
      saveToJWT: true,
      access: {
        create: canAssignRole,
        update: canAssignRole,
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
        { label: 'Disabled', value: 'disabled' },
      ],
      defaultValue: 'active',
      required: true,
      index: true,
      access: {
        update: fieldAdminOnly,
      },
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'preferredLanguage',
      type: 'select',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Arabic', value: 'ar' },
      ],
      defaultValue: 'en',
    },
    {
      name: 'dataScope',
      type: 'select',
      options: [
        { label: 'All assigned data', value: 'all' },
        { label: 'Assigned only', value: 'assigned_only' },
      ],
      defaultValue: 'all',
      admin: {
        description: 'Limits what records this user can see when their role would otherwise grant broader access.',
        condition: (data) => data?.role === 'agent' || data?.role === 'admin',
      },
    },
    {
      name: 'mfaEnabled',
      type: 'checkbox',
      defaultValue: false,
      label: 'MFA Enabled',
      admin: {
        condition: (data) => data?.role === 'admin' || data?.role === 'super_admin',
      },
    },
    {
      name: 'mfaSecret',
      type: 'text',
      label: 'MFA Secret (TOTP)',
      admin: {
        condition: (data) => data?.role === 'admin' || data?.role === 'super_admin',
        description: 'Base32 TOTP secret. Keep confidential.',
      },
      access: {
        read: fieldAdminOnly,
        update: fieldAdminOnly,
      },
    },
    {
      name: 'timezone',
      type: 'text',
      defaultValue: 'Asia/Muscat',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'lastLoginAt',
      type: 'date',
      admin: { readOnly: true },
      access: { update: fieldAdminOnly },
    },
  ],
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (user && (user.status === 'suspended' || user.status === 'disabled')) {
          throw new Error('Your account is not active. Please contact support.')
        }
        return user
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const payload = req.payload
        if (operation === 'create') {
          await writeAudit(payload, {
            actor: req.user,
            action: 'user_created',
            resource: 'users',
            resourceId: doc.id,
            newValue: { id: doc.id, email: doc.email, role: doc.role },
            req,
          })
        } else if (operation === 'update') {
          if (previousDoc?.role !== doc.role) {
            await writeAudit(payload, {
              actor: req.user,
              action: 'role_changed',
              resource: 'users',
              resourceId: doc.id,
              oldValue: { role: previousDoc?.role },
              newValue: { role: doc.role },
              req,
            })
          }
          if (previousDoc?.status !== doc.status) {
            const action =
              doc.status === 'suspended'
                ? 'user_suspended'
                : doc.status === 'active' && previousDoc?.status !== 'active'
                  ? 'user_reactivated'
                  : null
            if (action) {
              await writeAudit(payload, {
                actor: req.user,
                action,
                resource: 'users',
                resourceId: doc.id,
                oldValue: { status: previousDoc?.status },
                newValue: { status: doc.status },
                req,
              })
            }
          }
        }
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await writeAudit(req.payload, {
          actor: req.user,
          action: 'user_deleted',
          resource: 'users',
          resourceId: doc.id,
          oldValue: { id: doc.id, email: doc.email },
          req,
        })
        return doc
      },
    ],
  },
}
