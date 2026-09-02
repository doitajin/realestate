export const authMessages = {
  en: {
    'auth.accountPending': 'Your account is awaiting approval. You will be able to log in once it is approved.',
    'auth.accountInactive': 'Your account is not active. Please contact support.',
    'auth.resetPasswordSubject': 'Reset your password — RealEstate Oman',
    'auth.resetPasswordTitle': 'Reset your password',
    'auth.resetPasswordGreeting': 'Hi{{name}}, we received a request to reset your password. This link expires in 1 hour.',
    'auth.resetPasswordButton': 'Reset password',
    'auth.resetPasswordPaste': 'Or paste this link:',
    'auth.resetPasswordIgnore': 'If you did not request this, you can safely ignore this email.',
    'auth.agentRoleRequired': 'The linked user account must have the Agent role assigned in Users.',
  },
  ar: {
    'auth.accountPending': 'حسابك بانتظار الموافقة. ستتمكن من تسجيل الدخول بمجرد الموافقة عليه.',
    'auth.accountInactive': 'حسابك غير نشط. يرجى التواصل مع الدعم.',
    'auth.resetPasswordSubject': 'إعادة تعيين كلمة المرور — RealEstate Oman',
    'auth.resetPasswordTitle': 'إعادة تعيين كلمة المرور',
    'auth.resetPasswordGreeting': 'مرحباً{{name}}، تلقينا طلباً لإعادة تعيين كلمة مرورك. تنتهي صلاحية هذا الرابط خلال ساعة واحدة.',
    'auth.resetPasswordButton': 'إعادة تعيين كلمة المرور',
    'auth.resetPasswordPaste': 'أو الصق هذا الرابط:',
    'auth.resetPasswordIgnore': 'إذا لم تطلب هذا، يمكنك تجاهل هذا البريد بأمان.',
    'auth.agentRoleRequired': 'يجب أن يكون حساب المستخدم المرتبط قد تم تعيين دور الوكيل له في المستخدمين.',
  },
}

export const notificationMessages = {
  en: {
    'notification.agentApprovedTitle': 'Your agent application was approved',
    'notification.agentApprovedBody': 'Welcome to the agent network! You can now log in and manage listings.',
    'notification.agentRejectedTitle': 'Your agent application was not approved',
    'notification.agentRejectedBody': 'Unfortunately your application did not meet our current requirements.',
    'notification.agentRejectedReason': 'Reason: {{reason}}',
  },
  ar: {
    'notification.agentApprovedTitle': 'تمت الموافقة على طلب الوكالة',
    'notification.agentApprovedBody': 'مرحباً بك في شبكة الوكلاء! يمكنك الآن تسجيل الدخول وإدارة القوائم.',
    'notification.agentRejectedTitle': 'لم يتم الموافقة على طلب الوكالة',
    'notification.agentRejectedBody': 'للأسف لم يستوفِ طلبك المتطلبات الحالية.',
    'notification.agentRejectedReason': 'السبب: {{reason}}',
  },
}

export function t(key: string, lang: 'en' | 'ar' = 'en'): string {
  return authMessages[lang][key as keyof typeof authMessages.en]
    ?? notificationMessages[lang][key as keyof typeof notificationMessages.en]
    ?? key
}

export function tReplace(str: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, 'g'), v),
    str,
  )
}
