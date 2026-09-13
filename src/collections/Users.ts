import type { CollectionConfig } from 'payload'
import {
  permCreate,
  updateOwnOrAdmin,
  deleteSuperAdminOnly,
  fieldAdminOnly,
  canAssignRole,
} from '@/access'
import { writeAudit } from '@/lib/audit'
import { sessionAuthStrategy } from '@/lib/auth'
import { relationshipId } from '@/lib/documentAccess'
import { deleteReplacedAvatar } from '@/lib/avatarCleanup'
import { getServerUrl } from '@/lib/serverUrl'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { collections as labels } from '@/i18n'
import { t, tReplace } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: { en: labels['users'].labels.singular.en, ar: labels['users'].labels.singular.ar },
    plural: { en: labels['users'].labels.plural.en, ar: labels['users'].labels.plural.ar },
  },
  auth: {
    useSessions: true,
    strategies: [sessionAuthStrategy],
    tokenExpiration: 60 * 60 * 24 * 7, // 7 days
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
    forgotPassword: {
      generateEmailHTML: ({ token, user }: any) => {
        // Resolved per request so Docker can override the URL at runtime
        // (`NEXT_PUBLIC_SERVER_URL` is frozen into the bundle at build time).
        const url = `${getServerUrl()}/reset-password?token=${token}`
        const lang = user?.preferredLanguage === 'ar' ? 'ar' : 'en'
        const m = {
          en: {
            'auth.resetPasswordTitle': t('auth.resetPasswordTitle', 'en'),
            'auth.resetPasswordGreeting': t('auth.resetPasswordGreeting', 'en'),
            'auth.resetPasswordButton': t('auth.resetPasswordButton', 'en'),
            'auth.resetPasswordPaste': t('auth.resetPasswordPaste', 'en'),
            'auth.resetPasswordIgnore': t('auth.resetPasswordIgnore', 'en'),
          },
          ar: {
            'auth.resetPasswordTitle': t('auth.resetPasswordTitle', 'ar'),
            'auth.resetPasswordGreeting': t('auth.resetPasswordGreeting', 'ar'),
            'auth.resetPasswordButton': t('auth.resetPasswordButton', 'ar'),
            'auth.resetPasswordPaste': t('auth.resetPasswordPaste', 'ar'),
            'auth.resetPasswordIgnore': t('auth.resetPasswordIgnore', 'ar'),
          },
        }[lang]
        return `<!doctype html><html><head><meta charset="utf-8"><title>${m['auth.resetPasswordTitle']}</title></head>
<body style="margin:0;background:#f3f4f6;font-family:system-ui,Arial,sans-serif;color:#111827;">
<div style="max-width:520px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
<div style="background:#0f766e;color:#fff;padding:18px 24px;font-size:18px;font-weight:700;">RealEstate Oman</div>
<div style="padding:24px;"><h2 style="margin-top:0;">${m['auth.resetPasswordTitle']}</h2>
<p>${tReplace(m['auth.resetPasswordGreeting'], { name: user?.name ? ` ${user.name}` : '' })}</p>
<p><a href="${url}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">${m['auth.resetPasswordButton']}</a></p>
<p style="color:#6b7280;font-size:13px;">${m['auth.resetPasswordPaste']} ${url}</p></div>
<div style="padding:16px 24px;color:#6b7280;font-size:12px;border-top:1px solid #e5e7eb;">${m['auth.resetPasswordIgnore']}</div>
</div></body></html>`
      },
      generateEmailSubject: ({ user }: any) => {
        const lang = user?.preferredLanguage === 'ar' ? 'ar' : 'en'
        return t('auth.resetPasswordSubject', lang)
      },
    },
  },
  admin: {
    useAsTitle: 'name',
    group: labels['users'].group,
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'role' },
        },
      ],
    },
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
          label: { en: 'Profile', ar: 'الملف الشخصي' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['users'].fields.name },
                { name: 'email', type: 'email', required: true, admin: { width: '50%' }, label: labels['users'].fields.email },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', localized: true, admin: { width: "50%" }, label: labels['users'].fields.phone },
                {
                  name: 'preferredLanguage',
                  type: 'select',
                  options: [
                    { label: { en: 'English', ar: 'إنجليزي' }, value: 'en' },
                    { label: { en: 'Arabic', ar: 'عربي' }, value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' },
                  label: labels['users'].fields.preferredLanguage,
                },
              ],
            },
            { name: 'avatar', type: 'upload', relationTo: 'media', filterOptions: imageOnlyFilterOptions, validate: validateImageOnly, label: labels['users'].fields.avatar },
          ],
        },
        {
          label: { en: 'Role & Status', ar: 'الدور والحالة' },
          description: { en: 'The Super Admin flag, "Roles" (permission groups), and Manager above are RBAC controls managed by the Roles & Permissions system and are hidden from this form. "Primary role" below is this user\'s platform role — it drives login access, the admin dashboard, and what they can see across the portal.', ar: 'علامة السوبر أدمن، "الأدوار" (مجموعات الصلاحيات)، والمدير أعلاه هي عناصر تحكم RBAC يديرها نظام الأدوار والصلاحيات وتُخفي من هذا النموذج. "الدور الرئيسي" أدناه هو دور المستخدم في المنصة — يحدد الوصول للوحة التحكم وما يمكنهم رؤيته عبر البوابة.' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'role',
                  type: 'select',
                  label: labels['users'].fields.role,
                  options: [
                    { label: { en: 'Super Admin', ar: 'مدير أعلى' }, value: 'super_admin' },
                    { label: { en: 'Admin', ar: 'مدير النظام' }, value: 'admin' },
                    { label: { en: 'Agent', ar: 'وكيل' }, value: 'agent' },
                    { label: { en: 'Customer', ar: 'عميل' }, value: 'customer' },
                  ],
                  defaultValue: 'customer',
                  required: true,
                  index: true,
                  saveToJWT: true,
                  access: { create: canAssignRole, update: canAssignRole },
                  admin: { width: '50%', description: { en: 'Platform role used for access control and the dashboard. Distinct from the "Roles" (permission groups) field above.', ar: 'دور المنصة المستخدم للتحكم في الوصول ولوحة التحكم. يختلف عن حقل "الأدوار" (مجموعات الصلاحيات) أعلاه.' } },
                },
                {
                  name: 'status',
                  type: 'select',
                  label: labels['users'].fields.status,
                  options: [
                    { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
                    { label: { en: 'Active', ar: 'نشط' }, value: 'active' },
                    { label: { en: 'Suspended', ar: 'معلّق' }, value: 'suspended' },
                    { label: { en: 'Disabled', ar: 'معطّل' }, value: 'disabled' },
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
              label: labels['users'].fields.dataScope,
              options: [
                { label: { en: 'All assigned data', ar: 'جميع البيانات المسندة' }, value: 'all' },
                { label: { en: 'Assigned only', ar: 'المسندة فقط' }, value: 'assigned_only' },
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
          label: { en: 'Preferences', ar: 'التفضيلات' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'buyRentPreference',
                  type: 'select',
                  label: labels['users'].fields.buyRentPreference,
                  options: [
                    { label: { en: 'Buy', ar: 'شراء' }, value: 'buy' },
                    { label: { en: 'Rent', ar: 'إيجار' }, value: 'rent' },
                    { label: { en: 'Either', ar: 'أي منهما' }, value: 'either' },
                  ],
                  defaultValue: 'buy',
                  admin: { width: '50%' },
                },
                { name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', localized: true, admin: { width: "50%" }, label: labels['users'].fields.timezone },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'budgetMin', type: 'number', label: labels['users'].fields.budgetMin, min: 0, admin: { width: '50%' } },
                { name: 'budgetMax', type: 'number', label: labels['users'].fields.budgetMax, min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'preferredLocations', type: 'text', localized: true, label: labels['users'].fields.preferredLocations, hasMany: true },
          ],
        },
        {
          label: { en: 'Internal / MFA', ar: 'داخلي / المصادقة الثنائية' },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'MFA', ar: 'المصادقة الثنائية' },
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'mfaEnabled',
                  type: 'checkbox',
                  defaultValue: false,
                  label: labels['users'].fields.mfaEnabled,
                  access: { create: () => false, update: () => false },
                  admin: { condition: (data) => data?.role === 'admin' || data?.role === 'super_admin' },
                },
                {
                  name: 'mfaSecret',
                  type: 'text',
                  label: labels['users'].fields.mfaSecret,
                  hidden: true,
                  admin: {
                    condition: (data) => data?.role === 'admin' || data?.role === 'super_admin',
                    description: { en: 'Base32 TOTP secret. Keep confidential.', ar: 'سر Base32 TOTP. حافظ على سريته.' },
                  },
                  access: { read: () => false, create: () => false, update: () => false },
                },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Verification & audit', ar: 'التحقق والتدقيق' },
              admin: { initCollapsed: true },
              fields: [
                { name: 'emailVerified', type: 'checkbox', defaultValue: false, label: labels['users'].fields.emailVerified, admin: { readOnly: true } },
                { name: 'emailVerificationToken', type: 'text', admin: { readOnly: true, hidden: true }, access: { read: fieldAdminOnly, update: fieldAdminOnly } },
                { name: 'emailVerificationExpires', type: 'date', admin: { readOnly: true, hidden: true }, access: { read: fieldAdminOnly, update: fieldAdminOnly } },
                { name: 'lastLoginAt', type: 'date', admin: { readOnly: true }, access: { update: fieldAdminOnly }, label: labels['users'].fields.lastLoginAt },
              ],
            },
          ],
        },
        {
          // Oman PDPL — consent record + data-subject lifecycle (see
          // docs/oman-regulatory-compliance-audit.md §1.1 / §1.3 / §1.7).
          label: { en: 'Consent & Data Rights', ar: 'الموافقة وحقوق البيانات' },
          fields: [
            {
              type: 'collapsible',
              label: labels['users'].fields['consentSection'],
              fields: [
                {
                  name: 'consent',
                  type: 'group',
                  label: labels['users'].fields['consent'],
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'policyVersion',
                          type: 'text',
                          admin: { width: '33.333%', readOnly: true },
                          label: labels['users'].fields['consent.policyVersion'],
                        },
                        {
                          name: 'consentedAt',
                          type: 'date',
                          admin: { width: '33.333%', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
                          label: labels['users'].fields['consent.consentedAt'],
                        },
                        {
                          name: 'marketingOptIn',
                          type: 'checkbox',
                          defaultValue: false,
                          admin: { width: '33.333%' },
                          label: labels['users'].fields['consent.marketingOptIn'],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Erasure', ar: 'الحذف' },
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'deletionRequestedAt',
                  type: 'date',
                  admin: {
                    readOnly: true,
                    date: { pickerAppearance: 'dayAndTime' },
                    description: {
                      en: 'Set when the user requests erasure. A 30-day grace period applies, after which the retention job anonymises or deletes the record.',
                      ar: 'يُعيَّن عند طلب صاحب البيانات الحذف. تُطبَّق فترة سماح 30 يومًا، وبعدها تعمل مهمة الاستبقاء على إخفاء هوية السجل أو حذفه.',
                    },
                  },
                  label: labels['users'].fields['deletionRequestedAt'],
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Ratings & Reviews', ar: 'التقييمات والمراجعات' },
          fields: [
            ratingSummaryField(REVIEW_CRITERIA.agent, (data) => data?.role === 'agent'),
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if ((data.status ?? originalDoc?.status) !== 'active') data.sessions = []
        return data
      },
    ],
    afterLogin: [
      ({ user, req }) => {
        // GraphQL mutations share req: login must not authorize a following
        // privileged mutation before this newly created session completes MFA.
        if (user.mfaEnabled) req.user = null
        return user
      },
    ],
    beforeLogin: [
      ({ user }) => {
        if (
          user &&
          (user.status === 'suspended' ||
            user.status === 'disabled' ||
            user.status === 'pending')
        ) {
          const lang = user?.preferredLanguage === 'ar' ? 'ar' : 'en'
          const key = user.status === 'pending' ? 'auth.accountPending' : 'auth.accountInactive'
          throw new Error(t(key, lang))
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
      async ({ doc, previousDoc, req, operation }) => {
        // Storage hygiene: when the avatar is replaced (or cleared) the old
        // media doc + its four image sizes are orphaned, so delete them. Runs
        // for every caller — profile form, admin panel, REST/GraphQL — so no
        // path can leak abandoned avatar files.
        if (operation !== 'update') return doc
        const previousAvatarId = relationshipId(previousDoc?.avatar)
        const nextAvatarId = relationshipId(doc?.avatar)
        // String compare: a populated relation (id as number) and a raw payload
        // value (id as string) must still count as "unchanged".
        if (!previousAvatarId || String(previousAvatarId) === String(nextAvatarId)) return doc
        await deleteReplacedAvatar({
          payload: req.payload,
          mediaId: previousAvatarId,
          userId: doc.id,
        })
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



