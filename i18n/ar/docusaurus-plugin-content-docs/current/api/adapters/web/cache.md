---
description: "حفظ قيم JSON في Cache Storage بالمتصفح مع محوّل cache في Strata Storage: الإعداد والتوفر وأسماء الذاكرة المؤقتة، والفرق عن التخزين المؤقت للطلبات."
---

# محوّل Cache

تخزين بيانات المفتاح/القيمة في Cache API بالمتصفح.

## الإعداد {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

يستخدم المحوّل **مفاتيح نصية وقيمًا قابلة للتحويل إلى JSON**. وهو يحوّل البيانات داخل ردود Cache API؛ ولا يخزّن `Request` أو `Response` باعتبارها القيمة التي تعيدها `storage.get()`. عند الحاجة إلى مطابقة طلبات HTTP أو إلى كائن `Response`، تُستخدم Cache API في المتصفح مباشرة.

## التوفر والسلوك {#availability-and-behavior}

يتطلب المحوّل الحالي `window` و`window.caches`. وهو متاح من صفحة في متصفح مدعوم، لا من النطاق العام لـ service worker. ويعتمد توفر Cache API وحصة التخزين على المتصفح والأصل. تنتهي صلاحية القيم عبر معالجة TTL في Strata؛ والقيمة المنتهية ليست بديلًا احتياطيًا برد قديم.

يقبل `StrataConfig.adapters.cache` الخيار `cacheName`. ولا يقبل `StorageOptions` لكل استدعاء أعلام المطابقة في Cache API مثل `ignoreSearch` أو `ignoreMethod` أو `ignoreVary`.

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## انظر أيضًا {#see-also}

- [مثال العمل دون اتصال](../../../examples/offline-support.md)
- [دليل TTL](../../../guides/features/ttl.md)
