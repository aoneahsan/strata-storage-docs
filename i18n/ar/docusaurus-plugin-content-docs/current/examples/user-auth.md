---
description: "حفظ حالة واجهة تسجيل الدخول في Strata Storage بينما يملك الخادم بيانات اعتماد الجلسة والصلاحيات: المسار الأساسي وحالة الجلسة والممارسات الجيدة."
---

# مثال مصادقة المستخدم

يحفظ Strata Storage بيانات مفتاح/قيمة لدى العميل. ولا يتحقق من هوية المستخدم ولا يصدر جلسة ولا يفرض صلاحيات الخادم. هذه مهام التطبيق المضيف. وفي تطبيق المتصفح، تُحفظ بيانات اعتماد الجلسة في ملف تعريف ارتباط `HttpOnly` يصدره الخادم؛ ولا تستطيع JavaScript ولا محوّل ملفات تعريف الارتباط في Strata إنشاءه.

## مسار مصادقة أساسي {#basic-authentication-flow}

نقاط النهاية التالية تخص التطبيق المضيف في المثال، لا Strata Storage. يتحقق الخادم من بيانات الاعتماد، ويضع ملف تعريف ارتباط الجلسة أو يمسحه، ولا يعيد إلى المتصفح إلا بيانات حساب غير سرية.

```typescript
import { defineStorage } from 'strata-storage';

const uiStorage = defineStorage({
  namespace: 'account-ui',
  defaultStorages: ['sessionStorage', 'memory'],
});

async function signIn(email: string, password: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Sign-in failed');

  const account = await response.json();
  await uiStorage.set('lastAccountView', account.defaultView, {
    storage: 'sessionStorage',
  });
  return account;
}

async function signOut() {
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Sign-out failed');
  await uiStorage.clear({ storage: 'sessionStorage' });
}
```

تفضيل الواجهة قيمة للتسهيل، لا دليل على أن الشخص سجّل الدخول. تُقرأ جلسة الخادم عند بدء التطبيق ويُفرض التحقق من الوصول في كل مسار محمي على الخادم.

## حالة الجلسة {#session-state}

```typescript
async function loadAccount() {
  const response = await fetch('/api/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not load the session');
  return response.json();
}
```

إذا كان التطبيق يستخدم تخزين Capacitor الأصلي لبيانات اعتماد محلية، فتُسجَّل المحوّلات الأصلية أولًا ويُتحقق من مسار القراءة في `secure` على جهاز. ومحوّل `secure` ليس نظام مصادقة على الخادم ولا يتيح اشتراط المصادقة الحيوية عبر `StorageOptions`.

## أفضل ممارسات الأمان {#security-best-practices}

- جعل الخادم المرجع في تسجيل الدخول والخروج والأدوار وحذف الحساب.
- عدم تخزين رمز وصول أو رمز تجديد في `localStorage` أو `sessionStorage` أو ملف تعريف ارتباط تكتبه JavaScript لمجرد إمكان تشفير القيمة.
- معاملة قيم Strata كمدخلات غير موثوقة عند إرسالها إلى خادم.
- مسح بيانات واجهة الحساب المؤقتة بعد أن يؤكد الخادم تسجيل الخروج.
- اختبار انتهاء الصلاحية والاسترداد مع واجهة الجلسة الحقيقية في التطبيق المضيف.

## انظر أيضًا {#see-also}

- [أنماط حالة الجلسة](../guides/patterns/sessions.md)
- [محوّل Secure](../api/adapters/capacitor/secure.md)
- [دليل التشفير](../guides/features/encryption.md)
