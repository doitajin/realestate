'use client'

import { useCallback } from 'react'
import { useTranslation } from '@payloadcms/ui'

/**
 * Admin-panel chrome strings (AI panels, location picker, icon picker, nav).
 *
 * ## Why these are NOT in `src/i18n/collections.{en,ar}.json`
 *
 * Payload filters its translation object before it reaches the browser:
 * `getTranslationsByContext(lang, 'client')` runs `filterKeys()` against
 * `clientTranslationKeys`, a hardcoded whitelist of Payload's *own* keys.
 * Everything else is dropped.
 *
 * Measured against this project's real config:
 *
 *     [en] total merged keys=1491  surviving client filter=11
 *     [en] custom keys in the catalog = 1480  surviving = 0
 *
 * So a custom key put in the catalog is stripped on the client and
 * `t('admin.logout.label')` renders the literal key string — worse than the
 * hardcoded English it replaced. The `collections.*` keys in that catalog are
 * unaffected by this because they are resolved **server-side** into `{en, ar}`
 * label objects (see `unflattenCollections` in `src/i18n/index.ts`) and reach
 * the UI through Payload's `getTranslation()`, never through a client `t()`.
 *
 * These components are client components that need hooks for state, so they
 * cannot use the server path. They therefore carry their own small table,
 * mirroring the precedent already set by `INSIGHT_LABELS` in
 * `src/lib/admin/insights.ts` (used by `InsightsView`).
 *
 * Only ~56 short strings live here, so the bundle cost is negligible.
 *
 * Interpolation is `{{var}}`, matching Payload's own `replaceVars()`.
 */

const EN = {
  // AI availability notice
  'admin.aiNotice.title': 'AI features are currently unavailable.',
  'admin.aiNotice.body': 'The central AI provider is not configured.',

  // AI status panel
  'admin.aiStatus.heading': 'AI Configuration Status',
  'admin.aiStatus.connected': 'Connected',
  'admin.aiStatus.disabled': 'Disabled',
  'admin.aiStatus.notConfigured': 'Not Configured',
  'admin.aiStatus.incomplete': 'Configuration Incomplete',
  'admin.aiStatus.sdkMissing': 'Provider SDK Missing',
  'admin.aiStatus.connectionFailed': 'Connection Failed',
  'admin.aiStatus.checking': 'Checking…',
  'admin.aiStatus.provider': 'Provider',
  'admin.aiStatus.model': 'Model',
  'admin.aiStatus.source': 'Source',
  'admin.aiStatus.keyEnv': 'API key: .env backup (no key stored in the database)',
  'admin.aiStatus.keyDatabase': 'API key: stored in the database',
  'admin.aiStatus.testing': 'Testing…',
  'admin.aiStatus.testConnection': 'Test Connection',
  'admin.aiStatus.testConnected': 'Connected.',
  'admin.aiStatus.testFailed': 'Failed.',
  'admin.aiStatus.testRequestFailed': 'Test request failed.',

  // RBAC note
  'admin.rbacNote.title': 'RBAC controls',
  'admin.rbacNote.body':
    'the Super Admin flag, the Roles (permission groups) field, and Manager are managed by the Roles & Permissions system and are hidden from this form. User access here is driven entirely by the platform Primary role below (Customer / Agent / Admin / Super Admin), which routes each user to their own dashboard.',

  // Nav
  'admin.logout.label': 'Logout',

  // Location picker
  'admin.locationPicker.geoUnsupported': 'Geolocation is not supported by this browser.',
  'admin.locationPicker.permissionDenied': 'Location permission denied.',
  'admin.locationPicker.unavailable': 'Location unavailable.',
  'admin.locationPicker.timeout': 'Location request timed out.',
  'admin.locationPicker.couldNotGet': 'Could not get your location.',
  'admin.locationPicker.useMyLocationTitle': 'Use my current location',
  'admin.locationPicker.geoUnavailableTitle': 'Geolocation not available',
  'admin.locationPicker.locating': 'Locating…',
  'admin.locationPicker.useMyLocation': 'Use my location',
  'admin.locationPicker.clearPin': 'Clear pin',
  'admin.locationPicker.help':
    'Click the map to drop a pin, drag to adjust, or use your current location. Coordinates are written to the Latitude / Longitude fields above.',
  'admin.locationPicker.mapAria': 'Property location map',

  // Icon picker
  'admin.iconPicker.fallbackLabel': 'Icon',
  'admin.iconPicker.noIconSelected': 'No icon selected',
  'admin.iconPicker.clear': 'Clear',
  'admin.iconPicker.searchPlaceholder': 'Search icons (e.g. pool, wifi, security)…',
  'admin.iconPicker.searchAria': 'Search icons',
  'admin.iconPicker.noMatch': 'No icons match “{{query}}”.',
  'admin.iconPicker.clearSearch': 'Clear search',

  // AI model select
  'admin.aiModel.fallbackLabel': 'Model',
  'admin.aiModel.freeSuffix': ' · free',
  'admin.aiModel.autoDefault': '(automatic default)',
  'admin.aiModel.currentSuffix': '{{value}} (current)',
  'admin.aiModel.selectProvider': 'Select a provider to load its models.',
  'admin.aiModel.loading': 'Loading models…',
  'admin.aiModel.loadFailed': 'Could not load models for {{provider}}.',
  'admin.aiModel.liveLoaded': 'Live models loaded from {{provider}}.',
  'admin.aiModel.noKey':
    'No API key configured for {{provider}}. Add a key above and click Refresh to load live models.',
  'admin.aiModel.unreachable':
    'Could not reach {{provider}}. Check the API key and click Refresh to try again.',
  'admin.aiModel.unsupported': 'Live model loading is not supported for this provider.',
  'admin.aiModel.noneLoaded': 'No models loaded yet.',
  'admin.aiModel.loadingShort': 'Loading…',
  'admin.aiModel.refresh': 'Refresh',
  'admin.imageOnly.rejected':
    'Only image files can be used here (JPEG, PNG, WebP, SVG, GIF, ICO). Nothing was uploaded.',

  // Property custom fields editor
  'admin.customFields.loading': 'Loading custom fields definition…',
  'admin.customFields.loadFailedTitle': 'Unable to load custom fields',
  'admin.customFields.emptyTitle': 'No custom fields created yet',
  'admin.customFields.emptyBody':
    'Create custom fields in the Property Custom Fields collection to start capturing tailored attributes for your properties.',
  'admin.customFields.emptyCta': 'Create custom field',
  'admin.customFields.noMatchTitle': 'No custom fields assigned to this property type',
  'admin.customFields.noMatchBody':
    'This property is set to {{type}}. You have {{count}} active custom field(s), but they are restricted to specific property types.',
  'admin.customFields.typeWithId': '{{name}} (ID #{{id}})',
  'admin.customFields.typeIdOnly': 'Type #{{id}}',
  'admin.customFields.typeNone': 'None',
  'admin.customFields.restrictedTo': 'Restricted to: {{types}}',
  'admin.customFields.allTypes': 'All types',
  'admin.customFields.showAllCta': 'Show all custom fields on this property',
  'admin.customFields.manageCta': 'Manage field type restrictions',
  'admin.customFields.heading': 'Property custom specifications',
  'admin.customFields.subheading':
    'Dynamically configured attributes based on the Property Custom Fields definition.',
  'admin.customFields.filledOf': '{{filled}} of {{total}} filled',
  'admin.customFields.typeBadge': 'Type: {{name}}',
  'admin.customFields.showAll': 'Show all fields',
  'admin.customFields.selectPlaceholder': '— Select —',
  'admin.customFields.yes': 'Yes',
  'admin.customFields.no': 'No',
  'admin.customFields.openFile': 'Open file',
  'admin.customFields.fileUrlPlaceholder': 'https://…',
} as const

const AR: Record<keyof typeof EN, string> = {
  'admin.aiNotice.title': 'ميزات الذكاء الاصطناعي غير متاحة حالياً.',
  'admin.aiNotice.body': 'لم يتم تكوين مزوّد الذكاء الاصطناعي المركزي.',

  'admin.aiStatus.heading': 'حالة تكوين الذكاء الاصطناعي',
  'admin.aiStatus.connected': 'متصل',
  'admin.aiStatus.disabled': 'معطّل',
  'admin.aiStatus.notConfigured': 'غير مُكوَّن',
  'admin.aiStatus.incomplete': 'التكوين غير مكتمل',
  'admin.aiStatus.sdkMissing': 'حزمة تطوير المزوّد مفقودة',
  'admin.aiStatus.connectionFailed': 'فشل الاتصال',
  'admin.aiStatus.checking': 'جارٍ التحقق…',
  'admin.aiStatus.provider': 'المزوّد',
  'admin.aiStatus.model': 'الطراز',
  'admin.aiStatus.source': 'المصدر',
  'admin.aiStatus.keyEnv': 'مفتاح API: نسخة احتياطية من .env (لا يوجد مفتاح مخزّن في قاعدة البيانات)',
  'admin.aiStatus.keyDatabase': 'مفتاح API: مخزّن في قاعدة البيانات',
  'admin.aiStatus.testing': 'جارٍ الاختبار…',
  'admin.aiStatus.testConnection': 'اختبار الاتصال',
  'admin.aiStatus.testConnected': 'تم الاتصال.',
  'admin.aiStatus.testFailed': 'فشل.',
  'admin.aiStatus.testRequestFailed': 'فشل طلب الاختبار.',

  'admin.rbacNote.title': 'عناصر التحكم في الصلاحيات',
  'admin.rbacNote.body':
    'إن علامة المشرف الأعلى وحقل الأدوار (مجموعات الصلاحيات) والمدير تُدار جميعها بواسطة نظام الأدوار والصلاحيات وهي مخفية عن هذا النموذج. يتحكم الدور الأساسي للمنصة أدناه (عميل / وسيط / مشرف / مشرف أعلى) بالكامل في وصول المستخدم هنا، وهو الذي يوجّه كل مستخدم إلى لوحة التحكم الخاصة به.',

  'admin.logout.label': 'تسجيل الخروج',

  'admin.locationPicker.geoUnsupported': 'تحديد الموقع الجغرافي غير مدعوم في هذا المتصفح.',
  'admin.locationPicker.permissionDenied': 'تم رفض إذن تحديد الموقع.',
  'admin.locationPicker.unavailable': 'الموقع غير متاح.',
  'admin.locationPicker.timeout': 'انتهت مهلة طلب الموقع.',
  'admin.locationPicker.couldNotGet': 'تعذّر تحديد موقعك.',
  'admin.locationPicker.useMyLocationTitle': 'استخدام موقعي الحالي',
  'admin.locationPicker.geoUnavailableTitle': 'تحديد الموقع غير متاح',
  'admin.locationPicker.locating': 'جارٍ تحديد الموقع…',
  'admin.locationPicker.useMyLocation': 'استخدام موقعي',
  'admin.locationPicker.clearPin': 'مسح العلامة',
  'admin.locationPicker.help':
    'انقر على الخريطة لإسقاط علامة، أو اسحبها لتعديلها، أو استخدم موقعك الحالي. تُكتب الإحداثيات في حقلي خط العرض / خط الطول أعلاه.',
  'admin.locationPicker.mapAria': 'خريطة موقع العقار',

  'admin.iconPicker.fallbackLabel': 'الأيقونة',
  'admin.iconPicker.noIconSelected': 'لم يتم اختيار أيقونة',
  'admin.iconPicker.clear': 'مسح',
  'admin.iconPicker.searchPlaceholder': 'ابحث عن الأيقونات (مثل: مسبح، واي فاي، أمن)…',
  'admin.iconPicker.searchAria': 'البحث عن الأيقونات',
  'admin.iconPicker.noMatch': 'لا توجد أيقونات مطابقة لـ «{{query}}».',
  'admin.iconPicker.clearSearch': 'مسح البحث',

  'admin.aiModel.fallbackLabel': 'الطراز',
  'admin.aiModel.freeSuffix': ' · مجاني',
  'admin.aiModel.autoDefault': '(الافتراضي التلقائي)',
  'admin.aiModel.currentSuffix': '{{value}} (الحالي)',
  'admin.aiModel.selectProvider': 'اختر مزوّداً لتحميل طرازاته.',
  'admin.aiModel.loading': 'جارٍ تحميل الطرازات…',
  'admin.aiModel.loadFailed': 'تعذّر تحميل الطرازات من {{provider}}.',
  'admin.aiModel.liveLoaded': 'تم تحميل الطرازات المباشرة من {{provider}}.',
  'admin.aiModel.noKey':
    'لا يوجد مفتاح API مُكوَّن لـ {{provider}}. أضف مفتاحاً أعلاه وانقر على تحديث لتحميل الطرازات المباشرة.',
  'admin.aiModel.unreachable':
    'تعذّر الوصول إلى {{provider}}. تحقّق من مفتاح API وانقر على تحديث للمحاولة مرة أخرى.',
  'admin.aiModel.unsupported': 'تحميل الطرازات المباشرة غير مدعوم لهذا المزوّد.',
  'admin.aiModel.noneLoaded': 'لم يتم تحميل أي طرازات بعد.',
  'admin.aiModel.loadingShort': 'جارٍ التحميل…',
  'admin.aiModel.refresh': 'تحديث',
  'admin.imageOnly.rejected':
    'يُسمح فقط بملفات الصور هنا (JPEG، PNG، WebP، SVG، GIF، ICO). لم يتم رفع أي ملف.',

  'admin.customFields.loading': 'جارٍ تحميل تعريف الحقول المخصصة…',
  'admin.customFields.loadFailedTitle': 'تعذّر تحميل الحقول المخصصة',
  'admin.customFields.emptyTitle': 'لم يتم إنشاء حقول مخصصة بعد',
  'admin.customFields.emptyBody':
    'أنشئ حقولاً مخصصة في مجموعة حقول العقار المخصصة لبدء تسجيل سمات مخصصة لعقاراتك.',
  'admin.customFields.emptyCta': 'إنشاء حقل مخصص',
  'admin.customFields.noMatchTitle': 'لا توجد حقول مخصصة مرتبطة بنوع العقار هذا',
  'admin.customFields.noMatchBody':
    'هذا العقار مضبوط على {{type}}. لديك {{count}} حقل مخصص نشط، لكنها مقيّدة بأنواع عقارات محددة.',
  'admin.customFields.typeWithId': '{{name}} (المعرّف #{{id}})',
  'admin.customFields.typeIdOnly': 'النوع #{{id}}',
  'admin.customFields.typeNone': 'لا يوجد',
  'admin.customFields.restrictedTo': 'مقيّد بـ: {{types}}',
  'admin.customFields.allTypes': 'جميع الأنواع',
  'admin.customFields.showAllCta': 'إظهار جميع الحقول المخصصة في هذا العقار',
  'admin.customFields.manageCta': 'إدارة قيود أنواع الحقول',
  'admin.customFields.heading': 'مواصفات العقار المخصصة',
  'admin.customFields.subheading':
    'سمات مُكوَّنة ديناميكياً وفقاً لتعريف حقول العقار المخصصة.',
  'admin.customFields.filledOf': 'تمت تعبئة {{filled}} من {{total}}',
  'admin.customFields.typeBadge': 'النوع: {{name}}',
  'admin.customFields.showAll': 'إظهار جميع الحقول',
  'admin.customFields.selectPlaceholder': '— اختر —',
  'admin.customFields.yes': 'نعم',
  'admin.customFields.no': 'لا',
  'admin.customFields.openFile': 'فتح الملف',
  'admin.customFields.fileUrlPlaceholder': 'https://…',
}

export const ADMIN_LABELS = { en: EN, ar: AR } as const

export type AdminTranslationKey = keyof typeof EN

export type AdminT = (key: AdminTranslationKey, vars?: Record<string, unknown>) => string

/** Same substitution rule as Payload's own `replaceVars()`. */
function interpolate(template: string, vars?: Record<string, unknown>): string {
  if (!vars) return template
  return template
    .split(/(\{\{.*?\}\})/)
    .map((part) => {
      if (part.startsWith('{{') && part.endsWith('}}')) {
        const name = part.slice(2, -2).trim()
        const value = vars[name]
        return value !== undefined && value !== null ? String(value) : part
      }
      return part
    })
    .join('')
}

/**
 * Translate an admin-panel string. Must be called inside a Payload admin tree.
 *
 *   const t = useAdminT()
 *   <button>{t('admin.aiStatus.testConnection')}</button>
 *   <p>{t('admin.aiModel.loadFailed', { provider })}</p>
 *
 * Reads the active language from Payload's i18n context (which *is* available
 * client-side) and resolves against the local table above.
 */
export function useAdminT(): AdminT {
  const { i18n } = useTranslation()
  const language = typeof i18n?.language === 'string' ? i18n.language : 'en'

  return useCallback<AdminT>(
    (key, vars) => {
      const table = language === 'ar' ? ADMIN_LABELS.ar : ADMIN_LABELS.en
      const template = table[key] ?? ADMIN_LABELS.en[key] ?? key
      return interpolate(template, vars)
    },
    [language],
  )
}
