---
description: "تخزين قيم صغيرة غير حساسة في ملفات تعريف الارتباط في المتصفح مع محوّلها في Strata Storage، ولماذا تناسب هذه الملفات البيانات القليلة: فهي ترافق كل طلب."
---

# محوّل ملفات تعريف الارتباط

تخزين قيم صغيرة غير حساسة في ملفات تعريف الارتباط في المتصفح.

:::info منطقة تخزين مشتركة
يستخدم المحوّل افتراضيًا البادئة `strata_` لأسماء ملفات تعريف الارتباط. ولا يسرد ولا يمسح إلا القيم المكتوبة في غلاف تخزين Strata. التفاصيل في [ملكية المفاتيح](../../../configuration.md#key-ownership).
:::

## الإعداد {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

يقبل `StrataConfig.adapters.cookies` الخيارين `secure` و`sameSite` ‏(`'strict'` أو `'lax'` أو `'none'`). وهما من إعدادات المثيل، لا خيارات تُمرر إلى `set()` أو `get()`. يحد المتصفح حجم ملف تعريف الارتباط؛ ويبلّغ هذا المحوّل عن حد قدره 4 KB لكل ملف.

لضبط نطاق أو مسار، يُنشأ `CookieAdapter` ويُسجَّل مباشرة:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

لا يمكن أن تكون ملفات تعريف الارتباط المكتوبة من JavaScript ‏`HttpOnly`، فلا ينبغي تخزين أسرار الجلسة بهذا المحوّل. وإذا احتاج خادم إلى ملف تعريف ارتباط للجلسة من نوع `HttpOnly`، فعليه أن يرسل ترويسة `Set-Cookie` بنفسه.

## انظر أيضًا {#see-also}

- [محوّلات التخزين](../README.md)
- [الإعدادات](../../../configuration.md)
- [مثال مصادقة المستخدم](../../../examples/user-auth.md)
