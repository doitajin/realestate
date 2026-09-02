import { collections } from '../src/i18n';

console.log('Users Plural Label:', collections['users']?.labels?.plural({ i18n: {}, t: (key: string) => key }));
console.log('Audit Logs Plural Label:', collections['audit-logs']?.labels?.plural({ i18n: {}, t: (key: string) => key }));
console.log('Feature Flags Plural Label:', collections['feature-flags']?.labels?.plural({ i18n: {}, t: (key: string) => key }));
