import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Update Arabic for remaining ---')

  // Update properties by slug (non-localized field)
  const propUpdates: Record<string, { ar: string; shortAr: string; descAr: string }> = {
    'ultra-luxury-5-bed-beachfront-villa-al-mouj': { ar: 'فيلا فاخرة فائقة بخمس غرف نوم على الواجهة البحرية في الموج', shortAr: 'فيلا فاخرة على الشاطئ بخمس غرف نوم مع مسبح لا متناهي وإطلالات بحرية.', descAr: 'تحفة معمارية في أرقى عناوين مسقط. مصممة للاحتفالات والعيش الساحلي بسهولة. تتميز بسقف مزدوج الارتفاع، وزجاج من الأرض إلى السقف، ومصعد خاص، وتشطيبات رخامية.' },
    'golf-course-view-penthouse-muscat-hills': { ar: 'بنتهاوس بإطلالة ملعب الغولف في تلال مسقط', shortAr: 'بنتهاوس فاخر في الطابق العلوي مع تراس واسع يطل على ملعب الغولف.', descAr: 'عيش راقي في تلال مسقط. يتميز بمصعد خاص بالبطاقة الذكية، وزجاج من الأرض إلى السقف، ومنصة ترفيه على السطح مع شواء.' },
    'modern-2-bed-marina-view-apartment': { ar: 'شقة عصرية بغرفتي نوم بإطلالة المارينا', shortAr: 'شقة مفروشة بالكامل بغرفتي نوم مع شرفة تطل على المارينا.', descAr: 'عيش فاخر على الواجهة المائية. مفروشة بأثاث معاصر، ومطبخ مجهز بأجهزة بوش، وأنظمة تحكم مناخية ذكية.' },
    'executive-4-bed-townhouse-shatti-al-qurum': { ar: 'تاون هاوس تنفيذي بأربع غرف نوم في شاطئ القرم', shortAr: 'تاون هاوس عائلي حديث بالقرب من شاطئ القرم ودار الأوبرا.', descAr: 'في الحي الدبلوماسي الراقي، يقدم مساحات سخية عبر ثلاثة طوابق مع فناء حديقة وشرفة غروب.' },
    'grade-a-fitted-commercial-office-al-khuwair': { ar: 'مكتب تجاري من الدرجة الأولى مجهز في الخوير', shortAr: 'مساحة مكتبية مجهزة مع قاعات اجتماعات ومكاتب تنفيذية.', descAr: 'المقر المثالي للشركة في الخوير. يتضمن استقبالاً، وقاعة اجتماعات لـ 12 شخصاً، وأربع مكاتب خاصة.' },
    'prime-residential-villa-plot-qurum-heights': { ar: 'قطعة أرض سكنية فاخرة في تلال القرم', shortAr: 'أرض سكنية نادرة مع إطلالات بحرية بانورامية.', descAr: 'فرصة بناء استثنائية على تلة القرم. تشمل الموافقات البلدية وكهرباء ثلاثية الطور ومياه.' },
    'luxury-3-bed-apartment-salalah': { ar: 'شقة فاخرة بثلاث غرف نوم في صلالة', shortAr: 'شقة جميلة بثلاث غرف نوم مع إطلالات بحرية في صلالة.', descAr: 'شقة فاخرة على بُعد دقائق من شلالات الخريف والشواطئ النقية. مثالية للسكن أو الاستثمار.' },
  }

  for (const [slug, { ar, shortAr, descAr }] of Object.entries(propUpdates)) {
    const prop = await payload.find({ collection: 'properties', where: { slug: { equals: slug } }, limit: 1 }).then(r => r.docs[0])
    if (prop) {
      const eTitle = typeof prop.title === 'object' ? prop.title : { en: prop.title as string }
      const eShort = prop.shortDescription && typeof prop.shortDescription === 'object' ? prop.shortDescription : { en: '' }
      const eDesc = prop.description && typeof prop.description === 'object' ? prop.description : { en: '' }
      await payload.update({
        collection: 'properties', id: prop.id,
        data: { title: { ...eTitle, ar }, shortDescription: { ...eShort, ar: shortAr }, description: { ...eDesc, ar: descAr } } as any,
      })
      console.log('  ✓ Property:', slug)
    } else {
      console.log('  ✗ Not found:', slug)
    }
  }

  // Update locations by slug
  const locUpdates: Record<string, string> = {
    'muscat': 'محافظة مسقط',
    'seeb': 'محافظة سيب',
    'bausher': 'محافظة بوسهر',
    'sohar': 'محافظة صحار',
    'salalah': 'محافظة ظفار',
    'al-mouj': 'الموج',
    'muscat-hills': 'تلال مسقط',
    'shati-al-qurum': 'شاطئ القرم',
    'madinat-al-sultan-qaboos': 'مدينة السلطان قابوس',
    'qurum-heights': 'تلال القرم',
    'al-khuwair': 'الخوير',
    'azaiba': 'العزيزية',
    'ghubrah': 'الغبرة',
    'bawshar': 'بوشر',
    'sohar-area': 'صحار',
    'salalah-area': 'صلالة',
  }

  for (const [slug, ar] of Object.entries(locUpdates)) {
    const loc = await payload.find({ collection: 'locations', where: { slug: { equals: slug } }, limit: 1 }).then(r => r.docs[0])
    if (loc) {
      const existing = typeof loc.name === 'object' ? loc.name : { en: loc.name as string }
      await payload.update({ collection: 'locations', id: loc.id, data: { name: { ...existing, ar } } })
      console.log('  ✓ Location:', slug)
    } else {
      console.log('  ✗ Not found:', slug)
    }
  }

  console.log('--- Done ---')
  process.exit(0)
}
main().catch(e => { console.error(e); process.exit(1) })
