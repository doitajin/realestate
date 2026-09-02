import { themeToCssVars } from '../src/lib/siteSettings'
import { toLabelString } from '../src/lib/adminLabel'

// Values exactly as currently stored in the site-settings global (nulls included)
const dbTheme: any = {
  primary: '#14635f', primaryDark: '#0f4d42', primaryLight: '#1f8473', primaryContent: '#ffffff',
  base100: '#ffffff', base200: '#f5f7f7', base300: '#e7ecec', baseContent: '#1b2227',
  success: '#12815a', warning: '#b45309', error: '#b42318', info: '#1f6feb',
  radiusField: '0.5rem', radiusCard: '0.75rem',
  radiusSelector: null, sizeSelector: null, sizeField: null, borderWidth: null,
  depth: '1', noise: '1',
  fontDisplay: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
  fontBody: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
}

const css = themeToCssVars(dbTheme)
console.log(css)
console.log('--- theme checks ---')
console.log('emits ": null"        :', /:\s*null/.test(css))
console.log('radius-selector line  :', css.split('\n').find((l) => l.includes('radius-selector'))?.trim())
console.log('falls back to default :', css.includes('--radius-selector: 0.5rem;'))

console.log('\n--- label resolver (the {en,ar} crash) ---')
const obj = { en: 'Brand color (main)', ar: 'لون العلامة (الرئيسي)' }
console.log('object @en ->', JSON.stringify(toLabelString(obj, 'en')))
console.log('object @ar ->', JSON.stringify(toLabelString(obj, 'ar')))
console.log('object, no locale ->', JSON.stringify(toLabelString(obj, undefined)))
console.log('plain string ->', JSON.stringify(toLabelString('Plain Label', 'ar')))
console.log('undefined ->', JSON.stringify(toLabelString(undefined, 'en')))
console.log('empty object ->', JSON.stringify(toLabelString({}, 'en')))
