/**
 * Add / update frontend catalogue keys in `messages/{en,ar}.json`.
 *
 * The counterpart of `scripts/add-admin-labels.ts`, which does the same job for
 * the Payload label catalogue (`src/i18n/collections.{en,ar}.json`).
 *
 * ## Why a script and not hand-edits
 *
 * `messages/{en,ar}.json` are ~1300 keys each and **must stay at parity**. Two
 * hand-edits per key invite the classic failure: the `en` key lands, the `ar`
 * key does not, and `verify-admin-i18n-keys.cjs` fails on a drift that is tedious
 * to locate. Here every addition is applied to both files in one pass, and the
 * script refuses to write when a key already exists with a *different* value —
 * so a collision is surfaced rather than silently clobbered.
 *
 * Both files round-trip byte-for-byte through `JSON.stringify(obj, null, 2)` +
 * a trailing newline (verified), so re-serialising does not churn the diff.
 *
 * Usage:
 *   npx tsx scripts/add-message-keys.ts            # apply
 *   npx tsx scripts/add-message-keys.ts --dry-run  # report only
 *
 * After running, always: `node scripts/verify-admin-i18n-keys.cjs`.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DRY = process.argv.includes('--dry-run')

type Addition = {
  /** Dotted path inside the catalogue, e.g. `dashboard.admin.controlCenter`. */
  key: string
  en: string
  ar: string
}

/**
 * Keys to add. Append to this table rather than editing the JSON by hand.
 *
 * Note: English copy must avoid an ASCII apostrophe (`'`) — next-intl's
 * MessageFormat treats it as a quoting character. Use `’` (U+2019).
 */
const ADDITIONS: Addition[] = [
  // --- Admin reports page (`dashboard/admin/reports`) -----------------------
  // Status stat labels reuse the existing `dashboard.status.*` namespace; only
  // the section titles, totals and export headers are new.
  { key: 'dashboard.admin.reportsAnalytics', en: 'Reports & Analytics', ar: 'التقارير والتحليلات' },
  {
    key: 'dashboard.admin.reportsAnalyticsDesc',
    en: 'Comprehensive metrics across properties, leads, viewings, and users',
    ar: 'مقاييس شاملة للعقارات والعملاء المحتملين والمعاينات والمستخدمين',
  },
  {
    key: 'dashboard.admin.reportsExportTitle',
    en: '{brand} — Reports & Analytics',
    ar: '{brand} — التقارير والتحليلات',
  },
  { key: 'dashboard.admin.backToControlCenter', en: 'Back to Control Center', ar: 'العودة إلى مركز التحكم' },
  { key: 'dashboard.admin.propertyInventory', en: 'Property Inventory', ar: 'مخزون العقارات' },
  { key: 'dashboard.admin.propertiesCount', en: '{count} properties', ar: '{count} عقار' },
  { key: 'dashboard.admin.totalProperties', en: 'Total Properties', ar: 'إجمالي العقارات' },
  { key: 'dashboard.admin.leadsCount', en: '{count} leads', ar: '{count} عميل محتمل' },
  { key: 'dashboard.admin.totalLeads', en: 'Total Leads', ar: 'إجمالي العملاء المحتملين' },
  { key: 'dashboard.admin.viewingsCount', en: '{count} requests', ar: '{count} طلب' },
  { key: 'dashboard.admin.totalViewings', en: 'Total Viewings', ar: 'إجمالي المعاينات' },
  { key: 'dashboard.admin.userAccounts', en: 'User Accounts', ar: 'حسابات المستخدمين' },
  { key: 'dashboard.admin.distributionByRole', en: 'Distribution by role', ar: 'التوزيع حسب الدور' },
  { key: 'dashboard.admin.admins', en: 'Admins', ar: 'المسؤولون' },
  { key: 'dashboard.admin.superAdmins', en: 'Super Admins', ar: 'المسؤولون الرئيسيون' },
  { key: 'dashboard.admin.visualBreakdown', en: 'Visual Breakdown', ar: 'تحليل مرئي' },
  {
    key: 'dashboard.admin.visualBreakdownDesc',
    en: 'Distributions across every segment',
    ar: 'التوزيعات عبر جميع الفئات',
  },
  { key: 'dashboard.admin.usersByRole', en: 'Users by Role', ar: 'المستخدمون حسب الدور' },
  {
    key: 'dashboard.admin.leadPipelineByStage',
    en: 'Lead Pipeline by Stage',
    ar: 'مسار العملاء المحتملين حسب المرحلة',
  },
  { key: 'dashboard.admin.requests', en: 'Requests', ar: 'الطلبات' },
  { key: 'dashboard.admin.colGroup', en: 'Group', ar: 'المجموعة' },
  { key: 'dashboard.admin.colSegment', en: 'Segment', ar: 'الفئة' },
  { key: 'dashboard.admin.colCount', en: 'Count', ar: 'العدد' },
  { key: 'dashboard.admin.viewingRequests', en: 'Viewing Requests', ar: 'طلبات المعاينة' },

  // --- Profile budget keys, missing from the next-intl catalogue ------------
  // These already existed in the LEGACY flat file `src/i18n/messages.{en,ar}.json`
  // but not in `messages/{en,ar}.json`, which is what next-intl loads. So
  // `PropertyPreferencesSummary` (agent lead detail) rendered the literal string
  // "profile.budgetRange" whenever a lead had a budget set — a live bug the key
  // gate could not see, because it was blind to `getTranslations`.
  //
  // Values are copied from the legacy file with its `{{var}}` syntax converted to
  // ICU `{var}`.
  { key: 'profile.budget', en: 'Budget', ar: 'الميزانية' },
  { key: 'profile.budgetRange', en: '{min} – {max}', ar: '{min} – {max}' },
  { key: 'profile.budgetFrom', en: 'From {min}', ar: 'من {min}' },
  { key: 'profile.budgetUpTo', en: 'Up to {max}', ar: 'حتى {max}' },

  // --- Agent follow-up form (`FollowUpForm`) --------------------------------
  // The form previously carried native `required`/`maxLength` only, and its
  // labels were hardcoded English — so `/ar/dashboard/agent/follow-ups` rendered
  // "Title", "Priority", "Due date", "Time", "Notes" and the priority options in
  // English. The labels and the zod messages they feed are added together here so
  // neither locale can drift.
  //
  // `validation.fields.*` only carries the fields that can actually emit a
  // `required` message (title, lead, dueDate, priority, type). `dueTime` and
  // `notes` are optional, so a label for them would be a key nothing can resolve.
  { key: 'validation.invalidDate', en: 'Enter a valid date.', ar: 'أدخل تاريخًا صالحًا.' },
  { key: 'validation.invalidTime', en: 'Enter a valid time.', ar: 'أدخل وقتًا صالحًا.' },
  { key: 'validation.fields.title', en: 'Title', ar: 'العنوان' },
  { key: 'validation.fields.lead', en: 'Lead', ar: 'العميل المحتمل' },
  { key: 'validation.fields.dueDate', en: 'Due date', ar: 'تاريخ الاستحقاق' },
  { key: 'validation.fields.priority', en: 'Priority', ar: 'الأولوية' },
  { key: 'validation.fields.type', en: 'Type', ar: 'النوع' },
  // `followUpTitle` is already the "Schedule follow-up" button label, so the
  // form's field label needs its own key rather than overloading that one.
  { key: 'agentLead.followUpTitleLabel', en: 'Title', ar: 'العنوان' },
  // The pre-existing `agentLead.followUpDate` reads just "Date", which no longer
  // matches the zod message ("Due date is required."). The label and the message
  // must agree, so the label gets its own key; `followUpDate` stays unused.
  { key: 'agentLead.followUpDueDate', en: 'Due date', ar: 'تاريخ الاستحقاق' },
  // `priorityLow`/`priorityHigh` already exist; `normal` and `urgent` did not,
  // and `priorityMedium` is not a synonym for the collection's `normal` slug.
  { key: 'agentLead.priorityNormal', en: 'Normal', ar: 'عادية' },
  { key: 'agentLead.priorityUrgent', en: 'Urgent', ar: 'عاجلة' },

  // --- `src/lib/validation.ts` — every message a primitive can emit ---------
  // These were literals inside `emailSchema`/`phoneSchema`/`optionalMoney`/…, so
  // any form using the English constants rendered English prose on `/ar` (the
  // Arabic contact form showed "Enter a valid phone number."). Each primitive is
  // now a `t`-taking factory and the English table mirrors this namespace
  // key-for-key — enforced by `tests/int/validation.int.spec.ts`.
  //
  // `min`/`minZero` are a deliberate pair: `nullableNumber` takes a `min`
  // argument, and "Must be 0 or greater." is better copy than "Must be at least 0."
  // for the common `min: 0` case.
  { key: 'validation.min', en: 'Must be at least {min}.', ar: 'يجب ألا يقل عن {min}.' },
  { key: 'validation.minZero', en: 'Must be 0 or greater.', ar: 'يجب أن يكون 0 أو أكثر.' },
  { key: 'validation.maxNumber', en: 'Must be {max} or fewer.', ar: 'يجب ألا يزيد عن {max}.' },
  {
    key: 'validation.futureDate',
    en: 'Date must be in the future.',
    ar: 'يجب أن يكون التاريخ في المستقبل.',
  },
  { key: 'validation.resetTokenMissing', en: 'Missing reset token.', ar: 'رمز إعادة التعيين مفقود.' },
  { key: 'validation.passwordRequired', en: 'Password is required.', ar: 'كلمة المرور مطلوبة.' },
  {
    key: 'validation.mfaCodeInvalid',
    en: 'Enter the 6-digit code.',
    ar: 'أدخل الرمز المكوّن من 6 أرقام.',
  },
  {
    key: 'validation.budgetRangeInvalid',
    en: 'Minimum budget cannot exceed maximum budget.',
    ar: 'لا يمكن أن تتجاوز الميزانية الدنيا الميزانية العليا.',
  },
  { key: 'validation.fields.reason', en: 'Rejection reason', ar: 'سبب الرفض' },
  { key: 'validation.fields.date', en: 'Date', ar: 'التاريخ' },
  { key: 'validation.fields.time', en: 'Time', ar: 'الوقت' },
  // Server-side uniqueness on `email`. Returned as `API_ERRORS.emailTaken` by
  // `api/register` + `api/agent-applications/register` and rendered by the
  // client, so it must be localised — the route cannot send prose.
  {
    key: 'validation.emailTaken',
    en: 'An account with this email already exists.',
    ar: 'يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل.',
  },

  // --- Admin dashboard split -------------------------------------------------
  // The old `/dashboard/admin` "Control Center" stacked the KPI header, the
  // user table, the security feed and the audit log on one page, and every one
  // of those sections was hardcoded English. Splitting it into an Overview hub
  // plus `/dashboard/admin/users` and `/dashboard/admin/security` means all of
  // that copy must now resolve through `t()` — so it lands here, en + ar
  // together, rather than as literals that would render English on `/ar`.
  //
  // `dashboard.status.suspended` / `.disabled` are added because the user-status
  // badges and `UserStatusToggle` render those two slugs, and neither existed.
  { key: 'dashboard.status.suspended', en: 'Suspended', ar: 'موقوف' },
  { key: 'dashboard.status.disabled', en: 'Disabled', ar: 'معطّل' },
  {
    key: 'dashboard.admin.controlCenterDesc',
    en: 'Super Admin overview · Signed in as {role}',
    ar: 'نظرة عامة للمسؤول الرئيسي · مسجّل الدخول باسم {role}',
  },
  { key: 'dashboard.admin.activeAdmins', en: 'Active admins', ar: 'المسؤولون النشطون' },
  { key: 'dashboard.admin.auditEntries', en: 'Audit entries', ar: 'سجلات التدقيق' },
  { key: 'dashboard.admin.adminTools', en: 'Admin Management Tools', ar: 'أدوات إدارة المسؤولين' },
  { key: 'dashboard.admin.siteSettings', en: 'Site Settings', ar: 'إعدادات الموقع' },
  { key: 'dashboard.admin.securityAuditCenter', en: 'Security & Audit Center', ar: 'مركز الأمان والتدقيق' },
  {
    key: 'dashboard.admin.securityAuditDesc',
    en: 'Account verification and event monitoring',
    ar: 'التحقق من الحساب ومراقبة الأحداث',
  },
  { key: 'dashboard.admin.usersTotal', en: '{count} total users', ar: '{count} إجمالي المستخدمين' },
  { key: 'dashboard.admin.usersExportTitle', en: '{brand} — User Accounts', ar: '{brand} — حسابات المستخدمين' },
  { key: 'dashboard.admin.auditExportTitle', en: '{brand} — Audit Log', ar: '{brand} — سجل التدقيق' },
  { key: 'dashboard.admin.openInCms', en: 'Open in CMS', ar: 'فتح في نظام الإدارة' },
  { key: 'dashboard.admin.viewAllInCms', en: 'View All in CMS', ar: 'عرض الكل في نظام الإدارة' },
  { key: 'dashboard.admin.currentAccount', en: 'Current Account', ar: 'الحساب الحالي' },
  { key: 'dashboard.admin.lastLogin', en: 'Last login', ar: 'آخر تسجيل دخول' },
  { key: 'dashboard.admin.activeAdminsBadge', en: '{count} active admins', ar: '{count} مسؤول نشط' },
  { key: 'dashboard.admin.recentSecurityEvents', en: 'Recent Security Events', ar: 'أحداث الأمان الأخيرة' },
  { key: 'dashboard.admin.noSecurityEvents', en: 'No recent security events.', ar: 'لا توجد أحداث أمان حديثة.' },
  { key: 'dashboard.admin.recentActivityAuditLog', en: 'Recent Activity Audit Log', ar: 'سجل النشاط الأخير' },
  { key: 'dashboard.admin.noAuditEntries', en: 'No audit entries yet.', ar: 'لا توجد سجلات تدقيق بعد.' },
  { key: 'dashboard.admin.colUser', en: 'User', ar: 'المستخدم' },
  { key: 'dashboard.admin.colRole', en: 'Role', ar: 'الدور' },
  { key: 'dashboard.admin.colStatus', en: 'Status', ar: 'الحالة' },
  { key: 'dashboard.admin.colLastLogin', en: 'Last login', ar: 'آخر تسجيل دخول' },
  { key: 'dashboard.admin.colAction', en: 'Action', ar: 'الإجراء' },
  { key: 'dashboard.admin.colResource', en: 'Resource', ar: 'المورد' },
  { key: 'dashboard.admin.colResourceId', en: 'Resource ID', ar: 'معرّف المورد' },
  { key: 'dashboard.admin.colBy', en: 'By', ar: 'بواسطة' },
  { key: 'dashboard.admin.colWhen', en: 'When', ar: 'الوقت' },
  { key: 'dashboard.admin.edit', en: 'Edit', ar: 'تعديل' },
  { key: 'dashboard.admin.suspend', en: 'Suspend', ar: 'تعليق' },
  { key: 'dashboard.admin.reactivate', en: 'Reactivate', ar: 'إعادة التنشيط' },
  { key: 'dashboard.admin.noUsers', en: 'No users found.', ar: 'لا يوجد مستخدمون.' },
  { key: 'dashboard.admin.signups', en: 'Signups', ar: 'التسجيلات' },
  { key: 'dashboard.admin.systemActor', en: 'system', ar: 'النظام' },
  { key: 'dashboard.admin.byActor', en: 'by {name}', ar: 'بواسطة {name}' },
  { key: 'dashboard.admin.roleSuperAdmin', en: 'Super Admin', ar: 'مسؤول رئيسي' },
  { key: 'dashboard.admin.roleAdmin', en: 'Admin', ar: 'مسؤول' },
  { key: 'dashboard.admin.roleAgent', en: 'Agent', ar: 'وكيل' },
  { key: 'dashboard.admin.roleCustomer', en: 'Customer', ar: 'عميل' },
]

// ---------------------------------------------------------------------------

type Json = Record<string, unknown>

function setPath(obj: Json, dotted: string, value: string, locale: string, report: string[]) {
  const parts = dotted.split('.')
  let node: Json = obj

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    const next = node[part]
    if (next === undefined) {
      node[part] = {}
    } else if (typeof next !== 'object' || next === null || Array.isArray(next)) {
      throw new Error(
        `${locale}: cannot descend into \`${parts.slice(0, i + 1).join('.')}\` — it holds a ${typeof next}, not an object.`,
      )
    }
    node = node[part] as Json
  }

  const leaf = parts[parts.length - 1]
  const existing = node[leaf]

  if (existing === undefined) {
    node[leaf] = value
    report.push(`  + ${dotted}`)
  } else if (existing === value) {
    report.push(`  = ${dotted} (unchanged)`)
  } else {
    throw new Error(
      `${locale}: \`${dotted}\` already exists with a different value.\n` +
        `      existing: ${JSON.stringify(existing)}\n` +
        `      proposed: ${JSON.stringify(value)}\n` +
        `    Pick a new key, or update the existing entry deliberately.`,
    )
  }
}

const enPath = path.join(ROOT, 'messages', 'en.json')
const arPath = path.join(ROOT, 'messages', 'ar.json')

const en = JSON.parse(fs.readFileSync(enPath, 'utf8')) as Json
const ar = JSON.parse(fs.readFileSync(arPath, 'utf8')) as Json

if (!ADDITIONS.length) {
  console.log('No additions declared in ADDITIONS — nothing to do.')
  process.exit(0)
}

const enReport: string[] = []
const arReport: string[] = []

for (const { key, en: enValue, ar: arValue } of ADDITIONS) {
  if (!enValue.trim() || !arValue.trim()) {
    throw new Error(`${key}: both locales need a non-empty value.`)
  }
  setPath(en, key, enValue, 'en', enReport)
  setPath(ar, key, arValue, 'ar', arReport)
}

// Parity guard: the two files must end up with the same key set.
const flatten = (o: Json, prefix = '', out: string[] = []) => {
  for (const [k, v] of Object.entries(o)) {
    const p = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v as Json, p, out)
    else out.push(p)
  }
  return out
}
const enKeys = flatten(en).sort()
const arKeys = flatten(ar).sort()
if (enKeys.length !== arKeys.length || enKeys.some((k, i) => k !== arKeys[i])) {
  const onlyEn = enKeys.filter((k) => !arKeys.includes(k))
  const onlyAr = arKeys.filter((k) => !enKeys.includes(k))
  throw new Error(
    `parity broken — en ${enKeys.length} / ar ${arKeys.length}\n` +
      `  only in en: ${onlyEn.slice(0, 10).join(', ') || '(none)'}\n` +
      `  only in ar: ${onlyAr.slice(0, 10).join(', ') || '(none)'}`,
  )
}

console.log(`additions declared : ${ADDITIONS.length}`)
console.log(`en keys            : ${enKeys.length}`)
console.log(`ar keys            : ${arKeys.length} (parity OK)`)
console.log('\nen:')
console.log(enReport.join('\n') || '  (none)')
console.log('ar:')
console.log(arReport.join('\n') || '  (none)')

if (DRY) {
  console.log('\n--dry-run — nothing written.')
  process.exit(0)
}

fs.writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n')
fs.writeFileSync(arPath, JSON.stringify(ar, null, 2) + '\n')
console.log('\nwritten: messages/en.json, messages/ar.json')

// NOTE: this script used to also emit a derived `src/i18n/validation.en.json`
// slice, the `validation` namespace alone, as an English default for
// `src/lib/validation.ts`. That default is gone — `t` is now a required
// parameter, so a call site that forgets a translation fails to compile instead
// of rendering English on `/ar`. Nothing is generated from this file any more,
// and the catalogue is the only source of validation copy. Tests that need
// English build it from `messages/en.json` via `tests/int/helpers/enValidation.ts`.
