import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { slugifyLocale } from '../src/lib/format'

/**
 * Seeds Arabic (`ar`) values for the content that is still English-only.
 *
 * Localized fields in Payload store one row per locale, so writing `ar` never
 * touches the existing `en` value. Every write goes through the Local API with
 * `locale: 'ar'`, so no field is overwritten in the default locale.
 *
 * Idempotent: re-running simply rewrites the same `ar` values.
 *
 * ── Slugs ──────────────────────────────────────────────────────────────────
 * `slug` is localized on the four URL-addressed collections (properties,
 * projects, developers, locations), so this script also writes the Arabic slug —
 * otherwise the Arabic page would have no URL of its own and would keep serving
 * the English one.
 *
 * The Arabic slug is **derived** from the Arabic name/title with
 * `slugifyLocale(..., 'ar')`, never hardcoded: the same function the write hooks
 * use, so the two can't drift, and re-running after a copy edit re-derives it.
 * That is also why no Arabic slug appears in the data maps below — the name is
 * already there, and it is the only source of truth.
 *
 * Run with:
 *   npx tsx scripts/seed-arabic.ts
 * (the `dotenv/config` import is what loads `.env` — a bare tsx run would
 * otherwise miss DATABASE_URL and PAYLOAD_SECRET.)
 */

const log = (mark: string, label: string) => console.log(`  ${mark} ${label}`)

async function main() {
  const payload = await getPayload({ config: await config })

  /** Find a document by its (non-localized) slug. */
  async function bySlug(collection: any, slug: string): Promise<any | undefined> {
    const res = await payload.find({
      collection,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    return res.docs[0]
  }

  /**
   * Write `ar` values for a document's top-level localized fields.
   * Non-localized fields are untouched because they are simply absent from
   * `arData`.
   */
  async function setAr(collection: any, slug: string, arData: Record<string, unknown>) {
    const doc = await bySlug(collection, slug)
    if (!doc) {
      log('✗', `${collection} not found: ${slug}`)
      return
    }
    await payload.update({ collection, id: doc.id, locale: 'ar', data: arData as any })
    log('✓', `${collection}: ${slug}`)
  }

  console.log('--- Arabic seed ---')

  // ───────────────────────────────────────────────────────────────────────────
  // 1. Developers — `name` is now localized, and `description` was NULL in EN
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[developers]')
  for (const [slug, v] of Object.entries(DEVELOPERS)) {
    const doc = await bySlug('developers', slug)
    // The English description was NULL for all five — fill it too, otherwise the
    // developer card reads as broken in the default locale.
    if (doc && !doc.description) {
      await payload.update({
        collection: 'developers',
        id: doc.id,
        data: { description: v.descriptionEn } as any,
      })
    }
    await setAr('developers', slug, {
      name: v.name,
      description: v.description,
      slug: slugifyLocale(v.name, 'ar'),
    })
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Projects — content fields plus the Custom Lifestyle Highlights
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[projects]')
  for (const [slug, v] of Object.entries(PROJECTS)) {
    const doc = await bySlug('projects', slug)
    if (!doc) {
      log('✗', `projects not found: ${slug}`)
      continue
    }
    // Array items must carry their ids so Payload updates the existing rows
    // rather than replacing them.
    const highlights = (Array.isArray(doc.customHighlights) ? doc.customHighlights : []).map(
      (h: any, i: number) => ({
        id: h.id,
        icon: h.icon ?? undefined,
        title: v.highlights[i]?.title ?? h.title,
        description: v.highlights[i]?.description ?? h.description,
      }),
    )

    await payload.update({
      collection: 'projects',
      id: doc.id,
      locale: 'ar',
      data: {
        name: v.name,
        shortDescription: v.shortDescription,
        description: v.description,
        addressLine: v.addressLine,
        customHighlights: highlights,
        slug: slugifyLocale(v.name, 'ar'),
      } as any,
    })
    log('✓', `projects: ${slug} (${highlights.length} highlights)`)
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Properties — remaining fields plus per-image alt text
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[properties]')
  for (const [slug, v] of Object.entries(PROPERTIES)) {
    const doc = await bySlug('properties', slug)
    if (!doc) {
      log('✗', `properties not found: ${slug}`)
      continue
    }

    const media = (Array.isArray(doc.propertyMedia) ? doc.propertyMedia : []).map(
      (m: any, i: number) => ({
        id: m.id,
        media: m.media,
        isPrimary: m.isPrimary,
        sortOrder: m.sortOrder,
        caption: m.caption ?? undefined,
        altText: `${v.title} — صورة ${i + 1}`,
      }),
    )

    const floorPlans = (Array.isArray(doc.floorPlans) ? doc.floorPlans : []).map((f: any) => ({
      id: f.id,
      file: f.file,
      floor: f.floor ?? undefined,
      title: 'مخطط الطابق',
      area: f.area,
      bedrooms: f.bedrooms,
      bathrooms: f.bathrooms,
      sortOrder: f.sortOrder,
    }))

    await payload.update({
      collection: 'properties',
      id: doc.id,
      locale: 'ar',
      data: {
        title: v.title,
        shortTitle: v.shortTitle,
        shortDescription: v.shortDescription,
        description: v.description,
        address: { addressLine: v.addressLine, landmark: v.landmark },
        slug: slugifyLocale(v.title, 'ar'),
        ...(v.furnishingDescription ? { furnishingDescription: v.furnishingDescription } : {}),
        ...(media.length ? { propertyMedia: media } : {}),
        ...(floorPlans.length ? { floorPlans } : {}),
      } as any,
    })
    log('✓', `properties: ${slug} (${media.length} alt texts, ${floorPlans.length} floor plans)`)
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 3b. Fill the English gaps — several of these fields were NULL in BOTH
  //     locales, so seeding `ar` alone would leave the default locale blank.
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[properties — English gaps]')
  for (const [slug, v] of Object.entries(PROPERTY_EN_GAPS)) {
    const doc = await bySlug('properties', slug)
    if (!doc) {
      log('✗', `properties not found: ${slug}`)
      continue
    }

    const data: Record<string, unknown> = {
      address: { addressLine: v.addressLine, landmark: v.landmark },
    }
    if (!doc.shortTitle) data.shortTitle = v.shortTitle
    if (!doc.furnishingDescription && v.furnishingDescription) {
      data.furnishingDescription = v.furnishingDescription
    }

    // Image alt text was NULL in every locale; give the default locale one too.
    const media = (Array.isArray(doc.propertyMedia) ? doc.propertyMedia : []).map(
      (m: any, i: number) => ({
        id: m.id,
        media: m.media,
        isPrimary: m.isPrimary,
        sortOrder: m.sortOrder,
        caption: m.caption ?? undefined,
        altText: m.altText ?? `${v.shortTitle} — image ${i + 1}`,
      }),
    )
    if (media.length) data.propertyMedia = media

    await payload.update({ collection: 'properties', id: doc.id, data: data as any })
    log('✓', `properties (en): ${slug}`)
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Taxonomies — already `localized: true`, only the data was missing
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[taxonomies]')
  for (const { collection, values } of TAXONOMIES) {
    let ok = 0
    for (const [slug, ar] of Object.entries(values)) {
      const doc = await bySlug(collection, slug)
      if (!doc) {
        log('✗', `${collection} not found: ${slug}`)
        continue
      }
      await payload.update({
        collection: collection as any,
        id: doc.id,
        locale: 'ar',
        data: { name: ar } as any,
      })
      ok++
    }
    console.log(`  ✓ ${collection}: ${ok}/${Object.keys(values).length}`)
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 4b. Document types — `name` AND `description` are both localized, so the
  //     generic taxonomy loop above (which writes only `name`) cannot cover it.
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n[document-types]')
  let docTypeOk = 0
  for (const [slug, v] of Object.entries(DOCUMENT_TYPES)) {
    const doc = await bySlug('document-types', slug)
    if (!doc) {
      log('✗', `document-types not found: ${slug}`)
      continue
    }
    await payload.update({
      collection: 'document-types',
      id: doc.id,
      locale: 'ar',
      data: { name: v.name, description: v.description } as any,
    })
    docTypeOk++
  }
  console.log(`  ✓ document-types: ${docTypeOk}/${Object.keys(DOCUMENT_TYPES).length}`)

  console.log('\n[locations]')
  let locOk = 0
  for (const [slug, ar] of Object.entries(LOCATIONS)) {
    const doc = await bySlug('locations', slug)
    if (!doc) {
      log('✗', `locations not found: ${slug}`)
      continue
    }
    await payload.update({
      collection: 'locations',
      id: doc.id,
      locale: 'ar',
      data: { name: ar, slug: slugifyLocale(ar, 'ar') } as any,
    })
    locOk++
  }
  console.log(`  ✓ locations: ${locOk}/${Object.keys(LOCATIONS).length}`)

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Notification templates — `name`/`subject`/`body` are localized
  // ───────────────────────────────────────────────────────────────────────────
  // These seven are the transactional copy behind enquiry/viewing emails. They
  // are keyed by `key`, not `slug`, so they need their own lookup.
  console.log('\n[notification-templates]')
  let tplOk = 0
  for (const [key, ar] of Object.entries(NOTIFICATION_TEMPLATES)) {
    const res = await payload.find({
      collection: 'notification-templates',
      where: { key: { equals: key } },
      limit: 1,
      depth: 0,
    })
    const doc = res.docs[0]
    if (!doc) {
      log('✗', `notification-templates not found: ${key}`)
      continue
    }
    await payload.update({
      collection: 'notification-templates',
      id: doc.id,
      locale: 'ar',
      data: ar as any,
    })
    tplOk++
  }
  console.log(`  ✓ notification-templates: ${tplOk}/${Object.keys(NOTIFICATION_TEMPLATES).length}`)

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Agents — `name` and `bio` are copy; `phone` is identity
  // ───────────────────────────────────────────────────────────────────────────
  // `agents` has no `slug`, so these are keyed by the (unique) login email.
  //
  // RESOLVED (2026-09-24). This block used to report 0/5 for a structural reason:
  // `agents.name` is `localized: true` **and** `required: true`, so Payload
  // rejected an `ar` write that omitted it ("This field is required") and the bio
  // could never be written on its own. The two options were (a) un-localize the
  // identity fields or (b) duplicate the identity values per locale. The answer
  // turned out to be a split:
  //   • `phone`  → un-localized (migration 20260924_140000). A phone number is
  //                the same string in every locale, so it is not written here.
  //   • `name`   → stays localized and gets the Arabic *form* of the name. On an
  //                Arabic-first site that is real content, not duplication — and
  //                supplying it is what unblocks `bio`.
  console.log('\n[agents — name + bio]')
  let agentOk = 0
  for (const [email, v] of Object.entries(AGENT_CONTENT)) {
    const res = await payload.find({
      collection: 'agents',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
    })
    const doc = res.docs[0]
    if (!doc) {
      log('✗', `agents not found: ${email}`)
      continue
    }
    try {
      await payload.update({
        collection: 'agents',
        id: doc.id,
        locale: 'ar',
        data: { name: v.name, bio: v.bio } as any,
      })
      agentOk++
    } catch (err: any) {
      // Surface the field-level detail: a bare `status: 400` hides which field
      // failed, and for localized+required fields that is the whole story.
      const details = err?.data?.errors ?? err?.cause?.errors ?? []
      console.log(`  ✗ agents ${email}: ${err?.message ?? err}`)
      for (const d of details) console.log(`      ${d.path ?? d.field ?? '?'}: ${d.message}`)
    }
  }
  const agentMark = agentOk === Object.keys(AGENT_CONTENT).length ? '✓' : '!'
  console.log(`  ${agentMark} agents: ${agentOk}/${Object.keys(AGENT_CONTENT).length}`)

  console.log('\n--- Done ---')
  process.exit(0)
}

// ─────────────────────────────────────────────────────────────────────────────
// Content
// ─────────────────────────────────────────────────────────────────────────────

const DEVELOPERS: Record<string, { name: string; description: string; descriptionEn: string }> = {
  'al-mouj-muscat': {
    name: 'الموج مسقط ش.م.ع.ق',
    description:
      'مطوّر مجتمع الموج مسقط على الواجهة البحرية، أحد أبرز المشاريع المتكاملة في سلطنة عُمان.',
    descriptionEn:
      'Developer of the Al Mouj Muscat waterfront community, one of Oman\u2019s flagship integrated developments.',
  },
  'diyar-al-dawlia': {
    name: 'ديار الدولية',
    description: 'مطوّر عقاري متخصص في المجتمعات السكنية العمانية بأسعار مناسبة.',
    descriptionEn: 'Real-estate developer focused on affordable Omani residential communities.',
  },
  'muscat-hills-resort': {
    name: 'منتجع تلال مسقط ش.م.م',
    description: 'مطوّر منتجع وملعب غولف تلال مسقط والمساكن المحيطة به.',
    descriptionEn: 'Developer of the Muscat Hills golf resort and its surrounding residences.',
  },
  'omran-group': {
    name: 'مجموعة عمران',
    description: 'الذراع التنموية للسياحة والاستثمار العقاري في سلطنة عُمان.',
    descriptionEn: 'The tourism and real-estate development arm of the Sultanate of Oman.',
  },
  'sultan-qaboos-properties': {
    name: 'عقارات السلطان قابوس',
    description: 'مطوّر المشاريع السكنية والتجارية الراقية في مسقط.',
    descriptionEn: 'Developer of premium residential and commercial projects in Muscat.',
  },
}

const PROJECTS: Record<
  string,
  {
    name: string
    shortDescription: string
    description: string
    addressLine: string
    highlights: Array<{ title: string; description: string }>
  }
> = {
  'al-mouj-waterfront-residences': {
    name: 'مساكن الموج على الواجهة البحرية',
    shortDescription: 'مساكن حصرية على المارينا والواجهة البحرية.',
    description:
      'تقدّم مساكن الموج على الواجهة البحرية أسلوب حياة استثنائياً في قلب مسقط، مع وصول خاص إلى الشاطئ، ومارينا بـ ٤٠٠ رصيف، وممرات تجارية، ومطاعم فاخرة.',
    addressLine: 'مساكن الموج على الواجهة البحرية',
    highlights: [
      { title: 'مارينا بـ ٤٠٠ رصيف', description: 'مارينا ونادي يخوت بمستوى عالمي' },
      { title: 'ملعب غولف بطولي', description: 'ملعب من ١٨ حفرة بتصميم غريغ نورمان' },
      { title: 'واجهة بحرية خاصة', description: 'كيلومترات من الساحل البكر' },
    ],
  },
  'diyar-al-jazeera-residences': {
    name: 'مساكن ديار الجزيرة',
    shortDescription: 'مجتمع سكني مناسب للعائلات في مسقط.',
    description:
      'يوفّر ديار الجزيرة حياة فاخرة بأسعار مناسبة للعائلات العمانية، مع شقق واسعة وحدائق خضراء.',
    addressLine: 'مساكن ديار الجزيرة',
    highlights: [
      { title: 'حدائق المجتمع', description: 'حدائق منسّقة وارفة' },
      { title: 'مدارس قريبة', description: 'على مسافة سير من أفضل المدارس' },
      { title: 'ممر تجاري', description: 'متاجر ومطاعم على بعد خطوات' },
    ],
  },
  'sultan-qaboos-commercial-tower': {
    name: 'برج السلطان قابوس التجاري',
    shortDescription: 'برج مكاتب من الدرجة الأولى في الخوير.',
    description:
      'برج تجاري مميّز من ٢٥ طابقاً يقدّم مساحات مكتبية بمستوى عالمي مع مرافق حديثة وموقع متميز في الخوير.',
    addressLine: 'برج السلطان قابوس التجاري',
    highlights: [
      { title: 'موقع متميز', description: 'قلب الحي التجاري في الخوير' },
      { title: 'مواصفات الدرجة الأولى', description: 'تشطيبات وبنية تحتية فاخرة' },
      { title: 'مواقف واسعة', description: 'مواقف متعددة الطوابق في القبو' },
    ],
  },
  'the-links-at-muscat-hills': {
    name: 'ذا لينكس في تلال مسقط',
    shortDescription: 'شقق وتاون هاوس عصرية على ملعب الغولف.',
    description:
      'يمثّل ذا لينكس قمة الحياة العصرية في مجتمع الغولف بمسقط، مع مسابح لا متناهية ومساكن بنظام المنزل الذكي.',
    addressLine: 'ذا لينكس في تلال مسقط',
    highlights: [
      { title: 'إطلالات على ملعب الغولف', description: 'إطلالات مفتوحة على المساحات الخضراء' },
      { title: 'أتمتة المنزل الذكي', description: 'تحكم متكامل في التكييف والإضاءة' },
      { title: 'مسبح لا متناهي', description: 'مسبح منتجع بتحكم في درجة الحرارة' },
    ],
  },
}

const PROPERTIES: Record<
  string,
  {
    title: string
    shortTitle: string
    shortDescription: string
    description: string
    addressLine: string
    furnishingDescription?: string
    landmark: string
  }
> = {
  'ultra-luxury-5-bed-beachfront-villa-al-mouj': {
    title: 'فيلا فاخرة فائقة بخمس غرف نوم على الواجهة البحرية في الموج',
    shortTitle: 'فيلا على الشاطئ بخمس غرف',
    shortDescription: 'فيلا فاخرة على الشاطئ بخمس غرف نوم مع مسبح لا متناهي وإطلالات بحرية.',
    description:
      'تحفة معمارية في أرقى عناوين مسقط. مصممة للاحتفالات والعيش الساحلي بسهولة. تتميز بسقف مزدوج الارتفاع، وزجاج من الأرض إلى السقف، ومصعد خاص، وتشطيبات رخامية.',
    addressLine: 'الموج، مسقط',
    furnishingDescription: 'مفروشة بالكامل بأثاث مصمّم حسب الطلب.',
    landmark: 'قرب مارينا الموج',
  },
  'golf-course-view-penthouse-muscat-hills': {
    title: 'بنتهاوس بإطلالة ملعب الغولف في تلال مسقط',
    shortTitle: 'بنتهاوس بإطلالة الغولف',
    shortDescription: 'بنتهاوس فاخر في الطابق العلوي مع تراس واسع يطل على ملعب الغولف.',
    description:
      'عيش راقي في تلال مسقط. يتميز بمصعد خاص بالبطاقة الذكية، وزجاج من الأرض إلى السقف، ومنصة ترفيه على السطح مع شواء.',
    addressLine: 'تلال مسقط',
    furnishingDescription: 'مفروشة جزئياً بتشطيبات راقية.',
    landmark: 'قرب ملعب الغولف',
  },
  'modern-2-bed-marina-view-apartment': {
    title: 'شقة عصرية بغرفتي نوم بإطلالة المارينا',
    shortTitle: 'شقة بإطلالة المارينا',
    shortDescription: 'شقة مفروشة بالكامل بغرفتي نوم مع شرفة تطل على المارينا.',
    description:
      'عيش فاخر على الواجهة المائية. مفروشة بأثاث معاصر، ومطبخ مجهز بأجهزة بوش، وأنظمة تحكم مناخية ذكية.',
    addressLine: 'الموج، مسقط',
    furnishingDescription: 'مفروشة بالكامل بأثاث معاصر.',
    landmark: 'قرب المارينا',
  },
  'executive-4-bed-townhouse-shatti-al-qurum': {
    title: 'تاون هاوس تنفيذي بأربع غرف نوم في شاطئ القرم',
    shortTitle: 'تاون هاوس بأربع غرف',
    shortDescription: 'تاون هاوس عائلي حديث بالقرب من شاطئ القرم ودار الأوبرا.',
    description:
      'في الحي الدبلوماسي الراقي، يقدم مساحات سخية عبر ثلاثة طوابق مع فناء حديقة وشرفة غروب.',
    addressLine: 'شاطئ القرم، مسقط',
    furnishingDescription: 'غير مفروشة — تشطيبات جاهزة.',
    landmark: 'قرب دار الأوبرا السلطانية',
  },
  'grade-a-fitted-commercial-office-al-khuwair': {
    title: 'مكتب تجاري من الدرجة الأولى مجهز في الخوير',
    shortTitle: 'مكتب تجاري مجهز',
    shortDescription: 'مساحة مكتبية مجهزة مع قاعات اجتماعات ومكاتب تنفيذية.',
    description:
      'المقر المثالي للشركة في الخوير. يتضمن استقبالاً، وقاعة اجتماعات لـ ١٢ شخصاً، وأربع مكاتب خاصة.',
    addressLine: 'الخوير، مسقط',
    furnishingDescription: 'مجهزة بالكامل وجاهزة للعمل فوراً.',
    landmark: 'قرب مجمع الوزارات',
  },
  'prime-residential-villa-plot-qurum-heights': {
    title: 'قطعة أرض سكنية فاخرة في تلال القرم',
    shortTitle: 'أرض سكنية في تلال القرم',
    shortDescription: 'أرض سكنية نادرة مع إطلالات بحرية بانورامية.',
    description: 'فرصة بناء استثنائية على تلة القرم. تشمل الموافقات البلدية وكهرباء ثلاثية الطور ومياه.',
    addressLine: 'تلال القرم، مسقط',
    landmark: 'قرب الطريق الساحلي',
  },
  'luxury-3-bed-apartment-salalah': {
    title: 'شقة فاخرة بثلاث غرف نوم في صلالة',
    shortTitle: 'شقة بثلاث غرف في صلالة',
    shortDescription: 'شقة جميلة بثلاث غرف نوم مع إطلالات بحرية في صلالة.',
    description:
      'شقة فاخرة على بُعد دقائق من شلالات الخريف والشواطئ النقية. مثالية للسكن أو الاستثمار.',
    addressLine: 'صلالة، ظفار',
    furnishingDescription: 'مفروشة بالكامل.',
    landmark: 'قرب شاطئ الحافة',
  },
}

/**
 * These property fields were NULL in English *and* in Arabic, so seeding `ar`
 * alone would leave the default locale blank. Fill both.
 */
const PROPERTY_EN_GAPS: Record<
  string,
  { shortTitle: string; addressLine: string; landmark: string; furnishingDescription?: string }
> = {
  'ultra-luxury-5-bed-beachfront-villa-al-mouj': {
    shortTitle: 'Ultra-Luxury 5-Bed Beachfront Villa',
    addressLine: 'Al Mouj, Muscat',
    landmark: 'Near Al Mouj Marina',
    furnishingDescription: 'Fully furnished with bespoke furniture.',
  },
  'golf-course-view-penthouse-muscat-hills': {
    shortTitle: 'Penthouse with Golf Course View',
    addressLine: 'Muscat Hills',
    landmark: 'Next to the golf course',
    furnishingDescription: 'Partially furnished to a high specification.',
  },
  'modern-2-bed-marina-view-apartment': {
    shortTitle: 'Apartment with Marina View',
    addressLine: 'Al Mouj, Muscat',
    landmark: 'Near the marina',
    furnishingDescription: 'Fully furnished with contemporary furniture.',
  },
  'executive-4-bed-townhouse-shatti-al-qurum': {
    shortTitle: 'Executive 4-Bed Townhouse',
    addressLine: 'Shatti Al Qurum, Muscat',
    landmark: 'Near the Royal Opera House',
    furnishingDescription: 'Unfurnished — finished to a ready standard.',
  },
  'grade-a-fitted-commercial-office-al-khuwair': {
    shortTitle: 'Grade-A Fitted Office',
    addressLine: 'Al Khuwair, Muscat',
    landmark: 'Near the ministries district',
    furnishingDescription: 'Fully fitted and ready for immediate occupation.',
  },
  'prime-residential-villa-plot-qurum-heights': {
    shortTitle: 'Residential Villa Plot',
    addressLine: 'Qurum Heights, Muscat',
    landmark: 'Near the coastal road',
  },
  'luxury-3-bed-apartment-salalah': {
    shortTitle: 'Luxury 3-Bed Apartment',
    addressLine: 'Salalah, Dhofar',
    landmark: 'Near Al Haffa beach',
    furnishingDescription: 'Fully furnished.',
  },
}

const TAXONOMIES: Array<{ collection: string; values: Record<string, string> }> = [
  {
    collection: 'amenities',
    values: {
      '24-7-security-concierge': 'أمن وخدمة الكونسيرج ٢٤/٧',
      'barbecue-terrace': 'تراس الشواء',
      'children-play-area': 'منطقة ألعاب الأطفال',
      'close-to-schools': 'قريب من المدارس',
      'community-pool': 'مسبح المجتمع',
      'covered-basement-parking': 'مواقف مغطاة في القبو',
      'fully-equipped-gym': 'صالة رياضية مجهزة بالكامل',
      'high-speed-elevators': 'مصاعد عالية السرعة',
      'infinity-swimming-pool': 'مسبح لا متناهي',
      'landscaped-private-garden': 'حديقة خاصة منسّقة',
      'marina-berth-available': 'رصيف مارينا متاح',
      'pet-friendly': 'يسمح بالحيوانات الأليفة',
      'private-beach-access': 'وصول خاص إلى الشاطئ',
      'sauna-steam-room': 'ساونا وغرفة بخار',
      'smart-home-system': 'نظام المنزل الذكي',
      'tennis-court': 'ملعب تنس',
    },
  },
  {
    collection: 'features',
    values: {
      'built-in-wardrobes': 'خزائن مدمجة',
      'central-air-conditioning': 'تكييف مركزي',
      'double-height-ceilings': 'أسقف مزدوجة الارتفاع',
      'ducted-central-air-conditioning': 'تكييف مركزي بقنوات',
      'energy-efficient-windows': 'نوافذ موفّرة للطاقة',
      'floor-to-ceiling-panoramic-windows': 'نوافذ بانورامية من الأرض إلى السقف',
      'german-fitted-kitchen-appliances': 'أجهزة مطبخ ألمانية مدمجة',
      'italian-marble-flooring': 'أرضيات رخام إيطالي',
      'maid-room-with-en-suite': 'غرفة خادمة بحمام خاص',
      'private-plunge-pool': 'مسبح خاص صغير',
      'rooftop-entertaining-terrace': 'تراس ترفيهي على السطح',
      'sea-marina-view-balcony': 'شرفة بإطلالة على البحر والمارينا',
      'smart-home-automation': 'أتمتة المنزل الذكي',
      'underground-parking': 'مواقف تحت الأرض',
      'walk-in-dressing-suites': 'غرف ملابس واسعة',
    },
  },
  {
    collection: 'property-types',
    values: {
      apartment: 'شقة',
      'commercial-land': 'أرض تجارية',
      'commercial-office': 'مكتب تجاري',
      'luxury-villa': 'فيلا فاخرة',
      penthouse: 'بنتهاوس',
      'residential-land': 'أرض سكنية',
      'retail-space': 'مساحة تجارية',
      townhouse: 'تاون هاوس',
    },
  },
  {
    // The category taxonomies are separate collections from the leaf
    // `amenities` / `features` above — seeding the leaves left these English.
    collection: 'amenity-categories',
    values: {
      services: 'خدمات',
      outdoor: 'مساحات خارجية',
      'health-wellness': 'الصحة والعافية',
      connectivity: 'الاتصال',
      parking: 'المواقف',
      security: 'الأمن',
      recreation: 'الترفيه',
    },
  },
  {
    collection: 'feature-categories',
    values: {
      luxury: 'الفخامة',
      comfort: 'الراحة',
      sustainability: 'الاستدامة',
      technology: 'التقنية',
      exterior: 'التصميم الخارجي',
      interior: 'التصميم الداخلي',
    },
  },
  {
    collection: 'utilities',
    values: {
      // Note: this collection's slugs are the lower-cased English names and
      // contain a space — `waste management` is the real slug, not a typo.
      'waste management': 'إدارة النفايات',
      solar: 'الطاقة الشمسية',
      heating: 'التدفئة',
      ac: 'التكييف',
      sewage: 'الصرف الصحي',
      internet: 'الإنترنت',
      gas: 'الغاز',
      water: 'المياه',
      electricity: 'الكهرباء',
    },
  },
  {
    collection: 'property-subtypes',
    values: {
      // The slug here is the un-normalised English name, capital I included.
      Individual: 'فردي',
    },
  },
]

/**
 * `document-types` is the one taxonomy where `description` is localized as well
 * as `name`, so it needs its own map — the generic TAXONOMIES loop writes only
 * `name` and would leave `description` English.
 */
const DOCUMENT_TYPES: Record<string, { name: string; description: string }> = {
  'title-deed': { name: 'سند الملكية', description: 'مستند سند ملكية العقار' },
  'building-permit': { name: 'رخصة بناء', description: 'رخصة بناء إنشائية' },
  'floor-plan': { name: 'مخطط الطابق', description: 'مخطط معماري للطابق' },
  brochure: { name: 'كتيب تعريفي', description: 'كتيب تسويقي' },
  'virtual-tour': { name: 'جولة افتراضية', description: 'رابط جولة افتراضية ٣٦٠ درجة' },
}

const LOCATIONS: Record<string, string> = {
  muscat: 'محافظة مسقط',
  seeb: 'محافظة السيب',
  bausher: 'محافظة بوشر',
  sohar: 'محافظة صحار',
  salalah: 'محافظة ظفار',
  'al-mouj': 'الموج',
  'muscat-hills': 'تلال مسقط',
  'shati-al-qurum': 'شاطئ القرم',
  'madinat-al-sultan-qaboos': 'مدينة السلطان قابوس',
  'qurum-heights': 'تلال القرم',
  'al-khuwair': 'الخوير',
  azaiba: 'العذيبة',
  ghubrah: 'الغبرة',
  bawshar: 'بوشر',
  'sohar-area': 'صحار',
  'salalah-area': 'صلالة',
  // The two "City" variants sit alongside the governorate rows and were the
  // only locations left without Arabic (16/18 in the parity gate).
  'salalah-city': 'مدينة صلالة',
  'sohar-city': 'مدينة صحار',
}

/**
 * Arabic copy for the transactional templates.
 *
 * The `{{placeholder}}` tokens are substituted verbatim when the template is
 * rendered, so they must survive translation character-for-character — only the
 * surrounding prose is translated. Values that arrive at runtime (`{{status}}`,
 * `{{enquiryType}}`) are data, not copy, and stay as-is.
 */
const NOTIFICATION_TEMPLATES: Record<string, { name: string; subject: string; body: string }> = {
  enquiry_received: {
    name: 'تم استلام طلب (الوكيل)',
    subject: 'طلب جديد من {{customerName}}',
    body: 'قدّم {{customerName}} طلب {{enquiryType}} جديد بخصوص {{propertyTitle}}.',
  },
  saved_search_match: {
    name: 'مطابقة بحث محفوظ (العميل)',
    subject: 'مطابقة جديدة لـ {{searchName}}',
    body: 'توفّر عقار جديد {{purpose}} مطابق لـ {{searchName}}.',
  },
  viewing_agent_cancelled: {
    name: 'إلغاء معاينة من العميل (الوكيل)',
    subject: 'تم إلغاء المعاينة — {{propertyTitle}}',
    body: 'ألغى {{customerName}} معاينته لـ {{propertyTitle}}.',
  },
  viewing_agent_rescheduled: {
    name: 'طلب إعادة جدولة معاينة (الوكيل)',
    subject: 'طلب إعادة جدولة — {{propertyTitle}}',
    body: 'طلب {{customerName}} إعادة جدولة معاينته لـ {{propertyTitle}}.',
  },
  viewing_completed: {
    name: 'قيّم تجربتك (العميل)',
    subject: 'كيف كانت معاينتك؟',
    body: 'اكتملت معاينتك لـ {{propertyTitle}}. شارك تجربتك مع الآخرين.',
  },
  viewing_request_received: {
    name: 'طلب معاينة (الوكيل)',
    subject: 'طلب معاينة جديد — {{propertyTitle}}',
    body: 'طلب {{customerName}} معاينة لـ {{propertyTitle}} بتاريخ {{requestedDate}}.',
  },
  viewing_status_updated: {
    name: 'تغيّرت حالة المعاينة (العميل)',
    subject: 'تحديث المعاينة — {{propertyTitle}}',
    body: 'أصبحت معاينتك لـ {{propertyTitle}} {{status}}.',
  },
}

/**
 * Arabic name + biography per agent, keyed by the agent's login email.
 *
 * `name` stays `localized: true` and holds the Arabic *form* of the name — on an
 * Arabic-first site that is genuine content, not a duplicated value. It also has
 * to be supplied, because the field is `required: true`: Payload rejects an `ar`
 * write that omits it, which is what previously blocked `bio` entirely.
 */
const AGENT_CONTENT: Record<string, { name: string; bio: string }> = {
  'ahmed.balushi@realestate.om': {
    name: 'أحمد البلوشي',
    bio: 'خبرة تتجاوز 12 عامًا في الفلل الفاخرة المطلة على الشاطئ واقتناء العقارات لصالح العملاء من ذوي الملاءة العالية في مسقط والموج.',
  },
  'fatma.harthi@realestate.om': {
    name: 'فاطمة الحارثية',
    bio: 'مستشارة رائدة في البيع على الخارطة ومستشارة استثمارية، تتمتع بخبرة عميقة في المجتمعات السكنية ذات العائد المرتفع والبنتهاوسات الفاخرة.',
  },
  'khalid.rawahi@realestate.om': {
    name: 'خالد الرواحي',
    bio: 'متخصص في العقارات التجارية، يمثل أبراج المكاتب من الفئة الأولى والمجمعات التجارية وأراضي التطوير المميزة.',
  },
  'youssef.maskari@realestate.om': {
    name: 'يوسف المسكري',
    bio: 'خبير في العقارات السكنية بمعرفة واسعة بأحياء مسقط وبتقديم الإرشاد للمشترين لأول مرة.',
  },
  'aisha.zadjali@realestate.om': {
    name: 'عائشة الزدجالية',
    bio: 'مستشارة عقارية فاخرة متخصصة في العقارات المطلة على الواجهات المائية وخدمات انتقال المقيمين الأجانب.',
  },
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
