import { parseLocalizedJson } from '../../src/i18n/localized'
console.log('fn is', typeof parseLocalizedJson)
console.log('result:', parseLocalizedJson('{"en":"Loc it-rev-1789633084031"}'))
