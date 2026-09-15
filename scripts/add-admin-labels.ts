import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Adds the admin-label catalogue entries that `applyCatalogLabels()` in
 * `src/payload.config.ts` reads back at boot.
 *
 * ## Why these entries exist
 *
 * `verify-collection-labels.ts` found 72 project-authored label slots whose
 * resolved label is a **plain English string** rather than an `{en, ar}` object
 * — i.e. they render the same English text in both locales. They were never
 * wired because no catalogue entry existed for them, and a missing entry is
 * silently absorbed by Payload's auto-labelling (see the script's header).
 *
 * ## Key convention
 *
 * Path-based, array markers removed, matching what the hook derives:
 *
 *   fields.<path>                 field / group / array / collapsible label
 *   descriptions.<path>           admin.description
 *   options.<path>.<optionValue>  select option label
 *
 * `<path>` is the chain of `name`s from the scope root, e.g.
 * `milestones.phase`, `floorPlans.builtUpArea`, `meta.title`.
 *
 * Two deviations, both matching conventions already in the catalogue:
 *   - `site-settings` keys are **kebab-cased** (`fields.page-seo.key` for a field
 *     named `pageSeo`), so its keys are written kebab-cased and the hook tries a
 *     kebab-cased candidate;
 *   - `site-settings` **options** are **index-keyed** (`options.storage.acl.0`,
 *     `options.maps.provider.0`) rather than value-keyed, so `storage.provider`
 *     uses `.0`..`.8` in `STORAGE_PROVIDER_OPTIONS` order. Reordering that array
 *     re-labels the options — keep them in step.
 *
 * ## Idempotent
 *
 * Re-running adds nothing and rewrites nothing (byte-identical output). It
 * never overwrites an existing key, so hand-tuned translations survive.
 *
 * Usage: npx tsx scripts/add-admin-labels.ts [--dry-run]
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DRY = process.argv.includes('--dry-run')

type Entry = readonly [key: string, en: string, ar: string]

/** `collections.<slug>.<...>` keys, appended in the shape the hook looks up. */
const ENTRIES: readonly Entry[] = [
  // ── projects (46) — the flagship gap: 46 fields carried no label at all ──
  ['collections.projects.fields.name', 'Name', 'الاسم'],
  ['collections.projects.fields.slug', 'Slug', 'المُعرّف'],
  ['collections.projects.fields.reference', 'Reference', 'المرجع'],
  ['collections.projects.fields.developer', 'Developer', 'المطوّر'],
  ['collections.projects.fields.location', 'Location', 'الموقع'],
  ['collections.projects.fields.projectType', 'Project Type', 'نوع المشروع'],
  ['collections.projects.fields.shortDescription', 'Short Description', 'وصف مختصر'],
  ['collections.projects.fields.description', 'Description', 'الوصف'],
  ['collections.projects.fields.startingPrice', 'Starting Price', 'السعر الابتدائي'],
  ['collections.projects.fields.priceRangeMax', 'Price Range Max', 'الحد الأقصى لنطاق السعر'],
  ['collections.projects.fields.totalUnits', 'Total Units', 'إجمالي الوحدات'],
  ['collections.projects.fields.availableUnits', 'Available Units', 'الوحدات المتاحة'],
  ['collections.projects.fields.ownershipType', 'Ownership Type', 'نوع الملكية'],
  ['collections.projects.fields.status', 'Status', 'الحالة'],
  ['collections.projects.fields.completionStatus', 'Completion Status', 'حالة الإنجاز'],
  ['collections.projects.fields.expectedCompletionDate', 'Expected Completion Date', 'تاريخ الإنجاز المتوقع'],
  ['collections.projects.fields.constructionProgress', 'Construction Progress', 'نسبة تقدّم الإنشاء'],
  ['collections.projects.fields.featured', 'Featured', 'مميّز'],
  ['collections.projects.fields.publishedAt', 'Published At', 'تاريخ النشر'],
  ['collections.projects.fields.heroImage', 'Hero Image', 'الصورة الرئيسية'],
  ['collections.projects.fields.brochure', 'Brochure', 'الكتيّب'],
  ['collections.projects.fields.masterPlan', 'Master Plan', 'المخطط العام'],
  ['collections.projects.fields.virtualTourUrl', 'Virtual Tour Url', 'رابط الجولة الافتراضية'],
  ['collections.projects.fields.gallery', 'Gallery', 'معرض الصور'],
  ['collections.projects.fields.amenities', 'Amenities', 'المرافق'],
  ['collections.projects.fields.features', 'Features', 'المزايا'],
  ['collections.projects.fields.latitude', 'Latitude', 'خط العرض'],
  ['collections.projects.fields.longitude', 'Longitude', 'خط الطول'],
  ['collections.projects.fields.mapZoom', 'Map Zoom', 'تكبير الخريطة'],
  ['collections.projects.fields.addressLine', 'Address Line', 'سطر العنوان'],
  // milestones[]
  ['collections.projects.fields.milestones.phase', 'Phase', 'المرحلة'],
  ['collections.projects.fields.milestones.title', 'Title', 'العنوان'],
  ['collections.projects.fields.milestones.status', 'Status', 'الحالة'],
  ['collections.projects.fields.milestones.timeframe', 'Timeframe', 'الإطار الزمني'],
  ['collections.projects.fields.milestones.description', 'Description', 'الوصف'],
  // floorPlans[]
  ['collections.projects.fields.floorPlans.title', 'Title', 'العنوان'],
  ['collections.projects.fields.floorPlans.planImage', 'Plan Image', 'صورة المخطط'],
  ['collections.projects.fields.floorPlans.bedrooms', 'Bedrooms', 'غرف النوم'],
  ['collections.projects.fields.floorPlans.bathrooms', 'Bathrooms', 'الحمّامات'],
  ['collections.projects.fields.floorPlans.builtUpArea', 'Built Up Area', 'المساحة المبنية'],
  ['collections.projects.fields.floorPlans.startingPrice', 'Starting Price', 'السعر الابتدائي'],
  // customHighlights[]
  ['collections.projects.fields.customHighlights.title', 'Title', 'العنوان'],
  ['collections.projects.fields.customHighlights.icon', 'Icon', 'الأيقونة'],
  ['collections.projects.fields.customHighlights.description', 'Description', 'الوصف'],
  // meta group
  ['collections.projects.fields.meta.title', 'Title', 'العنوان'],
  ['collections.projects.fields.meta.description', 'Description', 'الوصف'],

  // ── site-settings (13) — the pageSeo page-key select ──
  ['collections.site-settings.options.page-seo.key.home', 'Home', 'الرئيسية'],
  ['collections.site-settings.options.page-seo.key.about', 'About', 'من نحن'],
  ['collections.site-settings.options.page-seo.key.agents', 'Agents', 'الوكلاء'],
  ['collections.site-settings.options.page-seo.key.become-agent', 'Become an Agent', 'كن وكيلاً'],
  ['collections.site-settings.options.page-seo.key.contact', 'Contact', 'اتصل بنا'],
  ['collections.site-settings.options.page-seo.key.developers', 'Developers', 'المطوّرون'],
  ['collections.site-settings.options.page-seo.key.favorites', 'Favorites', 'المفضّلة'],
  ['collections.site-settings.options.page-seo.key.locations', 'Locations', 'المواقع'],
  ['collections.site-settings.options.page-seo.key.privacy', 'Privacy Policy', 'سياسة الخصوصية'],
  ['collections.site-settings.options.page-seo.key.projects', 'Projects', 'المشاريع'],
  ['collections.site-settings.options.page-seo.key.properties', 'Properties', 'العقارات'],
  ['collections.site-settings.options.page-seo.key.properties-search', 'Property Search', 'البحث عن عقار'],
  ['collections.site-settings.options.page-seo.key.terms', 'Terms of Service', 'شروط الخدمة'],
  // storage.provider — index-keyed, matching this file's local convention
  // (`options.storage.acl.0`, `options.maps.provider.0`). Order follows
  // STORAGE_PROVIDER_OPTIONS in src/lib/storageProviders.ts. Brand names are
  // deliberately identical in both locales; only the descriptors are translated.
  ['collections.site-settings.options.storage.provider.0', 'Local disk (default)', 'قرص محلي (افتراضي)'],
  ['collections.site-settings.options.storage.provider.1', 'Amazon S3', 'Amazon S3'],
  ['collections.site-settings.options.storage.provider.2', 'Cloudflare R2', 'Cloudflare R2'],
  ['collections.site-settings.options.storage.provider.3', 'DigitalOcean Spaces', 'DigitalOcean Spaces'],
  ['collections.site-settings.options.storage.provider.4', 'Wasabi', 'Wasabi'],
  ['collections.site-settings.options.storage.provider.5', 'Backblaze B2 (S3 API)', 'Backblaze B2 (واجهة S3)'],
  ['collections.site-settings.options.storage.provider.6', 'Linode Object Storage', 'Linode لتخزين الكائنات'],
  ['collections.site-settings.options.storage.provider.7', 'MinIO (self-hosted)', 'MinIO (استضافة ذاتية)'],
  ['collections.site-settings.options.storage.provider.8', 'Custom S3-compatible', 'متوافق مع S3 (مخصّص)'],

  // ── users (1) — the only visible one; rbacFieldsNote is a `ui` field and
  //    emailVerification* are `hidden: true`, so their labels never render ──
  [
    'collections.users.descriptions.dataScope',
    'Agents only: "Assigned only" limits this user to records where they are the assigned agent. Ignored for other roles.',
    'للوكلاء فقط: يقتصر خيار «المُعيَّن فقط» هذا المستخدم على السجلات التي يكون فيها الوكيل المُعيَّن. يُتجاهَل بالنسبة للأدوار الأخرى.',
  ],

  // ── media (4) — the auto-generated image-size groups ──
  ['collections.media.fields.sizes.thumbnail', 'Thumbnail', 'صورة مصغّرة'],
  ['collections.media.fields.sizes.card', 'Card', 'بطاقة'],
  ['collections.media.fields.sizes.medium', 'Medium', 'متوسطة'],
  ['collections.media.fields.sizes.large', 'Large', 'كبيرة'],

  // ── ai-usage (4) ──
  ['collections.ai-usage.fields.user', 'User', 'المستخدم'],
  ['collections.ai-usage.fields.day', 'Day', 'اليوم'],
  ['collections.ai-usage.fields.count', 'Count', 'العدد'],
  [
    'collections.ai-usage.descriptions.day',
    'UTC YYYY-MM-DD',
    'بالتوقيت العالمي (UTC) بصيغة YYYY-MM-DD',
  ],

  // ── properties / locations / developers (2 + 1 + 1) — the SEO meta group ──
  ['collections.properties.fields.meta.title', 'Title', 'العنوان'],
  ['collections.properties.fields.meta.description', 'Description', 'الوصف'],
  ['collections.locations.fields.meta.description', 'Description', 'الوصف'],
  ['collections.developers.fields.meta.description', 'Description', 'الوصف'],
  // The `meta` group is injected by `@payloadcms/plugin-seo` (see `seoPlugin` in
  // payload.config.ts), so `name: 'title'` never appears in the owning collection
  // file — these two slots stayed English while `meta.description` was wired.
  ['collections.locations.fields.meta.title', 'Title', 'العنوان'],
  ['collections.developers.fields.meta.title', 'Title', 'العنوان'],

  // ── descriptions that used to be inline `{ en, ar }` literals in the config ──
  //
  // These four globals/fields carried their copy as a hardcoded object, so the
  // catalogue could not see it and `applyCatalogLabels()` could not reach it.
  // Keys use the **plain field path** (not the `<path>.<english-slug>` form the
  // older entries use): shorter, and reachable by the hook's `descriptions.<path>`
  // lookup, so a future plain-string description at the same path still resolves.
  [
    'collections.seo-settings.descriptions.defaultOGImage',
    'Default image for social media sharing (Facebook, Twitter, WhatsApp). Recommended: 1200x630px JPG, PNG, or WebP. PDFs are not supported.',
    'الصورة الافتراضية للمشاركة على منصات التواصل (فيسبوك، تويتر، واتساب). يفضل أبعاد 1200x630 بكسل بصيغة JPG أو PNG أو WebP. ملفات PDF غير مدعومة.',
  ],
  [
    'collections.site-settings.descriptions.logo',
    'Website main logo (SVG, PNG, WebP, JPG). PDFs are not allowed.',
    'الشعار الرئيسي للموقع (SVG, PNG, WebP, JPG). ملفات PDF غير مسموحة.',
  ],
  [
    'collections.site-settings.descriptions.favicon',
    'Browser tab icon (.ico, .png, .svg). PDFs are not allowed.',
    'أيقونة تبويب المتصفح (.ico, .png, .svg). ملفات PDF غير مسموحة.',
  ],
  [
    'collections.site-settings.descriptions.pageSeo',
    'Override the SEO title, description and social share image for individual frontend pages. Leave a row blank to fall back to the global SEO settings. Each page key may only be used once.',
    'تجاوز عنوان وتوصيف وصورة مشاركة محركات البحث لصفحات الواجهة الأمامية الفردية. اترك الصف فارغاً للعودة إلى إعدادات تحسين محركات البحث العامة. يمكن استخدام مفتاح كل صفحة مرة واحدة فقط.',
  ],
  [
    'collections.site-settings.descriptions.pageSeo.ogImage',
    'Social share preview image for this page (JPG, PNG, WebP). PDFs are not allowed.',
    'صورة المعاينة للمشاركة الاجتماعية لهذه الصفحة (JPG, PNG, WebP). ملفات PDF غير مسموحة.',
  ],

  // ── ratingSummary (26) — a shared field factory rendered into three scopes ──
  //
  // `ratingSummaryField()` is one implementation used by properties, projects and
  // users, so its copy needs an entry per owning scope. Criterion keys differ per
  // scope (`REVIEW_CRITERIA`), hence the differing lengths.
  ['collections.properties.fields.ratingSummary', 'Ratings', 'التقييمات'],
  ['collections.properties.fields.ratingSummary.average', 'Average rating', 'متوسط التقييم'],
  ['collections.properties.fields.ratingSummary.count', 'Review count', 'عدد التقييمات'],
  ['collections.properties.fields.ratingSummary.distribution', 'Star distribution', 'توزيع النجوم'],
  ['collections.properties.fields.ratingSummary.value', 'Value for money', 'القيمة مقابل السعر'],
  ['collections.properties.fields.ratingSummary.location', 'Location', 'الموقع'],
  ['collections.properties.fields.ratingSummary.condition', 'Condition', 'الحالة'],
  ['collections.properties.fields.ratingSummary.accuracy', 'Listing accuracy', 'دقة الإعلان'],
  ['collections.projects.fields.ratingSummary', 'Ratings', 'التقييمات'],
  ['collections.projects.fields.ratingSummary.average', 'Average rating', 'متوسط التقييم'],
  ['collections.projects.fields.ratingSummary.count', 'Review count', 'عدد التقييمات'],
  ['collections.projects.fields.ratingSummary.distribution', 'Star distribution', 'توزيع النجوم'],
  ['collections.projects.fields.ratingSummary.value', 'Value for money', 'القيمة مقابل السعر'],
  ['collections.projects.fields.ratingSummary.location', 'Location', 'الموقع'],
  ['collections.projects.fields.ratingSummary.amenities', 'Amenities', 'المرافق'],
  [
    'collections.projects.fields.ratingSummary.constructionQuality',
    'Construction quality',
    'جودة البناء',
  ],
  ['collections.users.fields.ratingSummary', 'Ratings', 'التقييمات'],
  ['collections.users.fields.ratingSummary.average', 'Average rating', 'متوسط التقييم'],
  ['collections.users.fields.ratingSummary.count', 'Review count', 'عدد التقييمات'],
  ['collections.users.fields.ratingSummary.distribution', 'Star distribution', 'توزيع النجوم'],
  ['collections.users.fields.ratingSummary.responsiveness', 'Responsiveness', 'سرعة الاستجابة'],
  ['collections.users.fields.ratingSummary.knowledge', 'Market knowledge', 'المعرفة بالسوق'],
  ['collections.users.fields.ratingSummary.professionalism', 'Professionalism', 'الاحترافية'],
  [
    'collections.properties.descriptions.ratingSummary',
    'Calculated from approved customer reviews. Recalculated automatically — do not edit.',
    'تُحسب من التقييمات المعتمدة للعملاء. تُعاد حسابتها تلقائياً — لا تقم بالتعديل.',
  ],
  [
    'collections.projects.descriptions.ratingSummary',
    'Calculated from approved customer reviews. Recalculated automatically — do not edit.',
    'تُحسب من التقييمات المعتمدة للعملاء. تُعاد حسابتها تلقائياً — لا تقم بالتعديل.',
  ],
  [
    'collections.users.descriptions.ratingSummary',
    'Calculated from approved customer reviews. Recalculated automatically — do not edit.',
    'تُحسب من التقييمات المعتمدة للعملاء. تُعاد حسابتها تلقائياً — لا تقم بالتعديل.',
  ],
]

const FILES = { en: 'src/i18n/collections.en.json', ar: 'src/i18n/collections.ar.json' }

function load(rel: string): { abs: string; src: string; obj: Record<string, string>; eol: string; indent: string } {
  const abs = path.join(ROOT, rel)
  const src = fs.readFileSync(abs, 'utf8')
  const obj = JSON.parse(src) as Record<string, string>
  // Sniff, never assume: these files are CRLF while messages/*.json are LF.
  const eol = src.includes('\r\n') ? '\r\n' : '\n'
  const indent = src.match(/^\{\r?\n([ \t]+)/)?.[1] ?? '  '
  return { abs, src, obj, eol, indent }
}

function serialize(obj: Record<string, string>, eol: string, indent: string): string {
  return JSON.stringify(obj, null, indent).replace(/\n/g, eol) + eol
}

const files = { en: load(FILES.en), ar: load(FILES.ar) }

// Guard: prove our EOL/indent detection is right by round-tripping the file
// UNCHANGED. A mismatch means an assumed-indent mistake that would reformat
// 1400+ keys — refuse rather than write.
for (const [lang, f] of Object.entries(files)) {
  if (serialize(f.obj, f.eol, f.indent) !== f.src) {
    throw new Error(`REFUSING to write ${FILES[lang as 'en' | 'ar']}: round-trip mismatch`)
  }
}

const enKeys = new Set(Object.keys(files.en.obj))
const arKeys = new Set(Object.keys(files.ar.obj))
if (enKeys.size !== arKeys.size) {
  throw new Error(`REFUSING: catalogue size mismatch before edit (en ${enKeys.size} / ar ${arKeys.size})`)
}

// Duplicate keys inside ENTRIES would silently overwrite; catch it up front.
const seen = new Set<string>()
for (const [key] of ENTRIES) {
  if (seen.has(key)) throw new Error(`Duplicate entry in ENTRIES: ${key}`)
  seen.add(key)
}

const missingEn = ENTRIES.filter(([k]) => !enKeys.has(k))
const missingAr = ENTRIES.filter(([k]) => !arKeys.has(k))
if (missingEn.length !== missingAr.length) {
  throw new Error(
    `REFUSING: catalogues are out of step — ${missingEn.length} key(s) missing from en, ` +
      `${missingAr.length} from ar. Resolve the drift before adding.`,
  )
}

const toAdd = missingEn
const alreadyPresent = ENTRIES.length - toAdd.length

if (toAdd.length === 0) {
  console.log(`Nothing to do — all ${ENTRIES.length} keys already present in both catalogues.`)
  process.exit(0)
}

// Is the file sorted? If so, insert in sorted position to keep the diff clean
// and the file readable. If not, append (never reorder an unsorted file).
const sorted = (o: Record<string, string>) => {
  const k = Object.keys(o)
  return k.every((key, i) => i === 0 || k[i - 1] <= key)
}
const enSorted = sorted(files.en.obj)
const arSorted = sorted(files.ar.obj)

function addAll(obj: Record<string, string>, pairs: Array<[string, string]>, keepSorted: boolean) {
  const next: Record<string, string> = keepSorted ? {} : { ...obj }
  if (keepSorted) {
    const merged = new Map(Object.entries(obj))
    for (const [k, v] of pairs) merged.set(k, v)
    for (const k of [...merged.keys()].sort()) next[k] = merged.get(k)!
  } else {
    for (const [k, v] of pairs) next[k] = v
  }
  return next
}

const enNext = addAll(
  files.en.obj,
  toAdd.map(([k, en]) => [k, en] as [string, string]),
  enSorted,
)
const arNext = addAll(
  files.ar.obj,
  toAdd.map(([k, , ar]) => [k, ar] as [string, string]),
  arSorted,
)

if (Object.keys(enNext).length !== Object.keys(arNext).length) {
  throw new Error('REFUSING: post-edit catalogue size mismatch — en and ar would diverge.')
}

// Sanity: every new key must be readable back and carry both locales.
for (const [key] of toAdd) {
  if (!enNext[key]?.trim() || !arNext[key]?.trim()) {
    throw new Error(`REFUSING: ${key} would be written with a blank value.`)
  }
}

console.log(`catalogue keys  : en ${enKeys.size} -> ${Object.keys(enNext).length}  (+${toAdd.length})`)
console.log(`already present : ${alreadyPresent}`)
console.log(`file sorted     : en ${enSorted} / ar ${arSorted}`)

if (DRY) {
  console.log('\n--dry-run: nothing written.')
  process.exit(0)
}

fs.writeFileSync(files.en.abs, serialize(enNext, files.en.eol, files.en.indent), 'utf8')
fs.writeFileSync(files.ar.abs, serialize(arNext, files.ar.eol, files.ar.indent), 'utf8')

// Verify what actually landed on disk.
for (const [lang, rel] of Object.entries(FILES) as Array<['en' | 'ar', string]>) {
  const after = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')) as Record<string, string>
  if (Object.keys(after).length !== Object.keys(enNext).length) {
    throw new Error(`Post-write verification failed for ${rel}.`)
  }
  for (const [key] of toAdd) {
    const want = lang === 'en' ? enNext[key] : arNext[key]
    if (after[key] !== want) throw new Error(`Post-write mismatch for ${rel}: ${key}`)
  }
}
console.log(`\nWrote ${toAdd.length} key(s) to both catalogues. Verified on disk.`)
