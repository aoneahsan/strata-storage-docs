---
title: "أنماط حالة الجلسة"
topics: [session, ttl, web]
description: "حفظ حالة الجلسة لدى العميل مع Strata Storage، لكل علامة تبويب أو بعد إعادة التحميل، وتنظيفها عند تسجيل الخروج، وترك المصادقة والصلاحيات للخادم."
---

# أنماط حالة الجلسة

يستطيع Strata Storage الاحتفاظ **بحالة لدى العميل** لعلامة تبويب أو بعد إعادة التحميل. ولا ينشئ جلسة مصادقة على الخادم ولا يتحقق منها ولا يبطلها ولا يزامنها. تبقى المصادقة والصلاحيات على الخادم؛ وهناك يُصدر ملف تعريف ارتباط `HttpOnly` إذا احتاج التطبيق إلى بيانات اعتماد لجلسة المتصفح.

## حالة على نطاق علامة التبويب {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

يبقى `sessionStorage` بعد إعادة التحميل في علامة التبويب نفسها، لكنه يخص تلك العلامة. ولحالة تبقى بعد إغلاق العلامة، يُختار `localStorage` أو `indexedDB` صراحةً مع مراعاة أن مدة الاحتفاظ أطول.

## التنظيف عند تسجيل الخروج {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

تُمسح حالة التطبيق عند تسجيل الخروج بعد أن ينهي الخادم جلسة المصادقة. وتتوفر أيضًا `clear({ storage: 'sessionStorage', prefix: 'draft:' })` عندما تكون المجموعة المطابقة كلها ملكًا لهذا المثيل.

## الحالة على المستوى الأصلي {#native-state}

يستطيع تطبيق Capacitor اختيار `secure` لقيمة محلية حساسة بعد استدعاء `registerCapacitorAdapters(storage)`. ولا يوجد في `StorageOptions` العام خيار لنافذة مصادقة حيوية ولا لإتاحة Keychain؛ ويصف دليلا [iOS](../platforms/ios.md) و[Android](../platforms/android.md) الحدود المدعومة. ينبغي التحقق من الدوام الأصلي على جهاز.

## انظر أيضًا {#see-also}

- [دليل TTL](../features/ttl.md)
- [دليل المزامنة](../features/sync.md)
- [مثال مصادقة المستخدم](../../examples/user-auth.md)
- [عربة تسوق محلية](../../examples/shopping-cart.md)
