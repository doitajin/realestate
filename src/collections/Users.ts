import type { CollectionConfig } from 'payload'
import {
  permCreate,
  updateOwnOrAdmin,
  deleteSuperAdminOnly,
  fieldAdminOnly,
  canAssignRole,
} from '@/access'
import { writeAudit } from '@/lib/audit'

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7, // 7 days
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
    forgotPassword: {
      generateEmailHTML: ({ token, user }: any) => {
        const url = `${SERVER_URL}/reset-password?token=${token}`
        return `<!doctype html><html><head><meta charset="utf-8"><title>Reset your password</title></head>
<body style="margin:0;background:#f3f4f6;font-family:system-ui,Arial,sans-serif;color:#111827;">
<div style="max-width:520px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
<div style="background:#0f766e;color:#fff;padding:18px 24px;font-size:18px;font-weight:700;">RealEstate Oman</div>
<div style="padding:24px;"><h2 style="margin-top:0;">Reset your password</h2>
<p>Hi${user?.name ? ` ${user.name}` : ''}, we received a request to reset your password. This link expires in 1 hour.</p>
<p><a href="${url}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Reset password</a></p>
<p style="color:#6b7280;font-size:13px;">Or paste this link: ${url}</p></div>
<div style="padding:16px 24px;color:#6b7280;font-size:12px;border-top:1px solid #e5e7eb;">If you did not request this, you can safely ignore this email.</div>
</div></body></html>`
      },
      generateEmailSubject: () => 'Reset your password — RealEstate Oman',
    },
  },
  admin: {
    useAsTitle: 'name',
    group: 'System & Settings',
  },
  access: {
    admin: ({ req: { user } }) =>
      !!user && (user.role === 'admin' || user.role === 'super_admin' || user.role === 'agent'),
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') {
        // Agents may only read their own record and customer records (their
        // "My Clients" are derived from their own leads), never other staff.
        return { or: [{ role: { equals: 'customer' } }, { id: { equals: user.id } }] } as any
      }
      return { id: { equals: user.id } }
    },
    create: permCreate('users'),
    update: updateOwnOrAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'rbacFieldsNote',
      type: 'ui',
      admin: {
        components: {
          Field: {
            path: '@/components/admin/RbacFieldsNote#RbacFieldsNote',
          },
        },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Profile',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, admin: { width: '50%' } },
                { name: 'email', type: 'email', required: true, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', admin: { width: '50%' } },
                {
                  name: 'preferredLanguage',
                  type: 'select',
                  options: [
                    { label: 'English', value: 'en' },
                    { label: 'Arabic', value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' },
                },
              ],
            },
            { name: 'avatar', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          label: 'Role & Status',
          description:
            'The Super Admin flag, "Roles" (permission groups), and Manager above are RBAC controls managed by the Roles & Permissions system and are hidden from this form. "Primary role" below is this user’s platform role — it drives login access, the admin dashboard, and what they can see across the portal.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'role',
                  type: 'select',
                  label: 'Primary role',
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
                  access: { create: canAssignRole, update: canAssignRole },
                  admin: { width: '50%', description: 'Platform role used for access control and the dashboard. Distinct from the "Roles" (permission groups) field above.' },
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
                  access: { update: fieldAdminOnly },
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'dataScope',
              type: 'select',
              label: 'Data scope',
              options: [
                { label: 'All assigned data', value: 'all' },
                { label: 'Assigned only', value: 'assigned_only' },
              ],
              defaultValue: 'all',
              admin: {
                width: '100%',
                description:
                  'Agents only: "Assigned only" limits this user to records where they are the assigned agent. Ignored for other roles.',
                condition: (data) => data?.role === 'agent' || data?.role === 'admin',
              },
            },
          ],
        },
        {
          label: 'Preferences',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'buyRentPreference',
                  type: 'select',
                  label: 'Looking to',
                  options: [
                    { label: 'Buy', value: 'buy' },
                    { label: 'Rent', value: 'rent' },
                    { label: 'Either', value: 'either' },
                  ],
                  defaultValue: 'buy',
                  admin: { width: '50%' },
                },
                { name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'budgetMin', type: 'number', label: 'Budget (min)', min: 0, admin: { width: '50%' } },
                { name: 'budgetMax', type: 'number', label: 'Budget (max)', min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'preferredLocations', type: 'text', label: 'Preferred locations', hasMany: true },
          ],
        },
        {
          label: 'Internal / MFA',
          fields: [
            {
              type: 'collapsible',
              label: 'MFA',
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'mfaEnabled',
                  type: 'checkbox',
                  defaultValue: false,
                  label: 'MFA Enabled',
                  admin: { condition: (data) => data?.role === 'admin' || data?.role === 'super_admin' },
                },
                {
                  name: 'mfaSecret',
                  type: 'text',
                  label: 'MFA Secret (TOTP)',
                  admin: {
                    condition: (data) => data?.role === 'admin' || data?.role === 'super_admin',
                    description: 'Base32 TOTP secret. Keep confidential.',
                  },
                  access: { read: fieldAdminOnly, update: fieldAdminOnly },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Verification & audit',
              admin: { initCollapsed: true },
              fields: [
                { name: 'emailVerified', type: 'checkbox', defaultValue: false, label: 'Email verified', admin: { readOnly: true } },
                { name: 'emailVerificationToken', type: 'text', admin: { readOnly: true, hidden: true }, access: { read: fieldAdminOnly, update: fieldAdminOnly } },
                { name: 'emailVerificationExpires', type: 'date', admin: { readOnly: true, hidden: true }, access: { read: fieldAdminOnly, update: fieldAdminOnly } },
                { name: 'lastLoginAt', type: 'date', admin: { readOnly: true }, access: { update: fieldAdminOnly } },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (
          user &&
          (user.status === 'suspended' ||
            user.status === 'disabled' ||
            user.status === 'pending')
        ) {
          throw new Error(
            user.status === 'pending'
              ? 'Your account is awaiting approval. You will be able to log in once it is approved.'
              : 'Your account is not active. Please contact support.',
          )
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
