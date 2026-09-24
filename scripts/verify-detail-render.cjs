#!/usr/bin/env node
/**
 * Render-level locale gate for the property and project detail pages.
 *
 * The catalog-parity gate (`scripts/verify-locale-parity.ts`) proves the *data*
 * is translated. This gate proves the *chrome* is: it fetches both locales of
 * two property pages and one project page and asserts that
 *
 *   1. the expected localized chrome is present,
 *   2. none of the retired hardcoded English literals survive, and
 *   3. enum slugs (`sea`, `north_east`, `under_construction`, …) are no longer
 *      rendered as visible text.
 *
 * Requires a running server:
 *   npm run dev                     # or: npm run build && npm start
 *   node scripts/verify-detail-render.cjs
 *   BASE_URL=http://localhost:3000 node scripts/verify-detail-render.cjs
 *
 * Exits 1 on any failure.
 *
 * NOTE ON NODE FETCH AND THE PROXY: this machine exports HTTP_PROXY/HTTPS_PROXY
 * to a transparent proxy that rewrites localhost and turns `GET /` into an
 * endless redirect loop. Node's global `fetch` (undici) ignores those env vars
 * unless a dispatcher is configured, which is exactly what we want here — so
 * prefer `fetch` over `curl` for this gate (with curl you need `--noproxy '*'`).
 */
const fs = require('fs')
const path = require('path')

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000'

/**
 * Slugs are now localized, so each locale has its OWN slug. The verification
 * must therefore hit the *canonical* slug for the locale it is checking — using
 * the English slug under `/ar` would now (correctly) client-side-redirect and
 * only yield a pre-redirect shell, which this gate would mistake for a broken
 * page. Resolve each entity's per-locale slug from the dump produced by
 * `scripts/dump-slugs.ts` (which `verify-slug-urls-live.ts` also consumes).
 * If the manifest is missing, fall back to the legacy English slugs so the gate
 * still runs in a bare checkout (the `/ar` assertions will then be unreliable
 * and should be read with that caveat).
 */
const MANIFEST = path.join(__dirname, '..', '.workbuddy-ai', 'tmp', 'slugs.json')

const FIXTURES = {
  propertyA: { coll: 'properties', id: '19' },
  propertyB: { coll: 'properties', id: '25' },
  project: { coll: 'projects', id: '9' },
}

function loadManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))
  } catch {
    return null
  }
}

const MANIFEST_DATA = loadManifest()

function slugFor(coll, id, locale) {
  if (!MANIFEST_DATA) return null
  const entry = (MANIFEST_DATA[coll]?.locales?.[locale] || []).find((d) => String(d.id) === String(id))
  return entry ? entry.slug : null
}

// Legacy English slugs — kept only as a fallback when the manifest is absent.
const LEGACY = {
  propertyA: 'ultra-luxury-5-bed-beachfront-villa-al-mouj',
  propertyB: 'luxury-3-bed-apartment-salalah',
  project: 'al-mouj-waterfront-residences',
}

const SLUG = {
  propertyAEn: slugFor('properties', '19', 'en') || LEGACY.propertyA,
  propertyAAr: slugFor('properties', '19', 'ar') || LEGACY.propertyA,
  propertyBEn: slugFor('properties', '25', 'en') || LEGACY.propertyB,
  propertyBAr: slugFor('properties', '25', 'ar') || LEGACY.propertyB,
  projectEn: slugFor('projects', '9', 'en') || LEGACY.project,
  projectAr: slugFor('projects', '9', 'ar') || LEGACY.project,
}

if (!MANIFEST_DATA) {
  console.log(
    `WARN: slug manifest not found at ${MANIFEST}; using legacy English slugs only.\n` +
      '      Run `npx tsx scripts/dump-slugs.ts` to enable accurate per-locale checks.',
  )
}

// ---------------------------------------------------------------------------
// Expectations
// ---------------------------------------------------------------------------

/** Shared property-page chrome. */
const PROP_AR_CHROME = [
  'نظرة عامة', 'عن هذا المسكن', 'المواصفات', 'تفاصيل العقار وخصائصه',
  'مواصفات الوحدة', 'الغرف وتفاصيل المبنى', 'الحي', 'الموقع والإحداثيات',
  'افتح في خرائط جوجل', 'غرف النوم', 'دورات المياه',
  'نوع العقار', 'الرئيسية', 'العقارات', 'شارك الإدراج:', 'استفسر',
]

/** Property A: premium badge, 3 view types, north_east, fully furnished. */
const PROP_A_AR_EXTRA = [
  'إطلالة على البحر', 'إطلالة على الحديقة', 'إطلالة على المسبح',
  'شمال شرق', 'مفروش بالكامل', 'متميّز', 'جزء من',
]

/** Property B: builtUpArea=180 so the total-area stat renders; 1 floor plan. */
const PROP_B_AR_EXTRA = [
  'المخططات والتصاميم', 'المخططات المعمارية', 'إطلالة على البحر',
  'إطلالة على الحديقة', 'جنوب', 'مفروش جزئيًا', 'المساحة الإجمالية',
]

const PROJ_AR_EXPECT = [
  'تطوير رئيسي', 'الرؤية والمفهوم', 'تحفة معمارية',
  'ملخص المشروع', 'رمز المرجع', 'نوع المشروع', 'حالة الإنجاز', 'المخزون المتاح',
  'مرحلة التطوير', 'مجموعة الوحدات', 'موقع متميز', 'سلطنة عُمان', 'نوع الملكية',
  'استفسر الآن', 'المطوّر الرئيسي', 'عرض أعمال المطوّر',
  'الرئيسية', 'شارك المشروع:', 'سكني', 'تملّك حر',
]

const PROP_AR_FORBID = [
  'About This Residence', 'Property Details & Features', 'Architectural Blueprints',
  'Floor Plans & Layouts', 'Property Documents & Brochure',
  'Open in Google Maps', 'Total Area', 'Property Type', 'Click to View Full Size',
  'Verified Licensed Partner', 'Listing Advisor', 'Quick enquiry', 'Share Listing:',
  'Asking Price', 'Pricing', 'Floor plan layout', 'Layout Blueprint', 'Comfortable Layout',
  'Fitted Sanitary', 'Built-Up Area (BUA)', 'Media Walkthrough', 'Watch Video',
  'Starting From', 'Contact via WhatsApp', 'Property Specialist', 'Neighborhood',
  'Specifications', 'Exclusive Listing', 'Fully Furnished', 'Semi-Furnished',
  'Part of ', 'Was ', 'Sea View', 'Garden View', 'Pool View', 'Mountain View',
  'City View', 'Community View', 'North-East', 'North-West', 'South-East', 'South-West',
]

const PROJ_AR_FORBID = [
  'Master Development', 'Architectural Masterpiece', 'Master Site Plan', 'Project Summary',
  'Reference Code', 'Project Type', 'Completion Status', 'Available Inventory',
  'Development Phase', 'Unit Collection', 'Prime Location', 'Sultanate of Oman',
  'Download Brochure', 'Master Developer', 'Verified Developer Partner',
  'View Developer Portfolio', 'Visit Developer Website', 'Inquire Now',
  'Click to View Full Resolution Site Plan', 'Price Range', 'Starting Price',
  'Project Quick Metrics', 'Verified Masterplan', 'Active Development',
  'Freehold', 'GCC Only', 'Omani Only', 'Leasehold', 'Residential', 'Commercial',
]

/**
 * Rendered-token form (`>slug<`) so a serialized RSC prop value or a class name
 * can't produce a false hit.
 */
const SLUG_FORBID = [
  '>sea<', '>mountain<', '>garden<', '>pool<', '>city<', '>street<', '>community<', '>park<',
  '>north<', '>south<', '>east<', '>west<', '>north_east<', '>north_west<',
  '>south_east<', '>south_west<',
  '>under_construction<', '>off_plan<', '>renovation<', '>mixed_use<',
  '>resort_hospitality<', '>gcc_only<', '>citizen_only<', '>leasehold<', '>featured<',
  '>premium<', '>new_launch<', '>semi_furnished<', '>fully_furnished<', '>unfurnished<',
  '>freehold<', '>residential<', '>commercial<',
]

const PROP_EN_EXPECT = [
  'About This Residence', 'Property Details & Features', 'Open in Google Maps',
  'Property Type', 'Share Listing:', 'Asking Price',
  'Sea View', 'Garden View', 'North-East', 'Fully Furnished', 'Part of ',
]

const PROP_B_EN_EXPECT = [
  'Floor Plans & Layouts', 'Architectural Blueprints', 'Click to View Full Size',
  'Semi-Furnished', 'South', 'Total Area',
]

const PROJ_EN_EXPECT = [
  'Master Development', 'Architectural Masterpiece', 'Project Summary',
  'Reference Code', 'Project Type', 'Completion Status', 'Available Inventory',
  'Development Phase', 'Unit Collection', 'Prime Location', 'Sultanate of Oman',
  'Master Developer', 'View Developer Portfolio', 'Inquire Now', 'Freehold',
]

// ---------------------------------------------------------------------------

/**
 * Reduce a fetched document to rendered text.
 *
 * The `<script>`/`<style>` strip is essential: next-intl serializes the message
 * catalog into the RSC payload, so a *key* such as `ownershipFreehold` or
 * `factProjectTypeResidential` would otherwise match a "Freehold"/"Residential"
 * needle and report a leak that does not exist in the DOM.
 */
function renderedText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

let failures = 0

async function fetchPage(path) {
  const url = `${BASE_URL}${path}`
  const res = await fetch(url, { redirect: 'follow' })
  const html = await res.text()
  if (!res.ok) {
    console.log(`  ✗ HTTP ${res.status} for ${url}`)
    failures += 1
  }
  return html
}

function check(label, html, expect, forbid) {
  const body = renderedText(html)
  const missing = expect.filter((s) => !body.includes(s))
  const found = forbid.filter((s) => body.includes(s))

  console.log(`\n=== ${label} ===`)
  console.log(`  expected present : ${expect.length - missing.length}/${expect.length}`)
  for (const s of missing) {
    console.log(`    ✗ MISSING: ${JSON.stringify(s)}`)
    failures += 1
  }
  console.log(`  forbidden absent : ${forbid.length - found.length}/${forbid.length}`)
  for (const s of found) {
    console.log(`    ✗ LEAKED ENGLISH: ${JSON.stringify(s)}`)
    failures += 1
  }
}

async function main() {
  console.log(`Verifying rendered detail pages against ${BASE_URL}`)

  const propAAr = await fetchPage(`/ar/properties/${SLUG.propertyAAr}`)
  const propBAr = await fetchPage(`/ar/properties/${SLUG.propertyBAr}`)
  const projAr = await fetchPage(`/ar/projects/${SLUG.projectAr}`)
  const propAEn = await fetchPage(`/en/properties/${SLUG.propertyAEn}`)
  const propBEn = await fetchPage(`/en/properties/${SLUG.propertyBEn}`)
  const projEn = await fetchPage(`/en/projects/${SLUG.projectEn}`)

  check('PROPERTY A /ar (premium, 3 views)', propAAr, [...PROP_AR_CHROME, ...PROP_A_AR_EXTRA], [...PROP_AR_FORBID, ...SLUG_FORBID])
  check('PROPERTY B /ar (has floor plan)', propBAr, [...PROP_AR_CHROME, ...PROP_B_AR_EXTRA], [...PROP_AR_FORBID, ...SLUG_FORBID])
  check('PROJECT   /ar', projAr, PROJ_AR_EXPECT, [...PROJ_AR_FORBID, ...SLUG_FORBID])
  check('PROPERTY A /en', propAEn, PROP_EN_EXPECT, [])
  check('PROPERTY B /en', propBEn, PROP_B_EN_EXPECT, [])
  check('PROJECT   /en', projEn, PROJ_EN_EXPECT, [])

  console.log(
    failures === 0
      ? '\nPASS — Arabic chrome complete, no English leaks, /en unregressed.'
      : `\nFAIL — ${failures} problem(s).`,
  )
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((err) => {
  console.error('\nERROR — is the server running?')
  console.error(err.message)
  process.exit(1)
})
