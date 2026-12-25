---
title: "أنماط التخزين المؤقت"
topics: [cache, ttl, web]
description: "تخزين القيم مؤقتًا مع Strata Storage: القراءة مع ملء الذاكرة عند الغياب، وحداثة TTL، والإبطال عند تغيّر المصدر، ومحوّل Cache API، وحدود المنصات."
---

# أنماط التخزين المؤقت مع Strata Storage

ينبغي أن يكون لكل عنصر مخزّن مؤقتًا مفتاح وحد لحداثته وطريقة لإبطاله عند تغيّر المصدر. يوفر Strata Storage عمليات المفتاح/القيمة وTTL؛ والتطبيق هو الذي يقرر متى يكون استخدام القيمة المخزّنة مؤقتًا آمنًا.

## نمط Cache-Aside {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

تسجل `defineStorage()` محوّلات الويب. ويصبح أول عنصر متاح في `defaultStorages` هو الافتراضي. والمفتاح المنتهي يُقرأ `null`؛ فيستدعي الطلب التالي `fetchFresh`.

## الإبطال {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

إذا كان لدى مثيل Strata واحد عدة محوّلات مسجلة، يُمرر `{ storage: 'indexedDB' }` إلى كل استدعاء يجب أن يستهدف ذلك المكان تحديدًا. وnamespace المفتاح وبادئته الفعلية أمران منفصلان عن نمط إبطال الذاكرة المؤقتة.

## محوّل Cache API {#cache-api-adapter}

يستخدم محوّل `cache` في Strata تخزين Cache في المتصفح **لقيم بمفاتيح نصية وقابلة للتحويل إلى JSON**. ولا يحفظ كائنات `Request` أو `Response` الأصلية ليعيدها كما هي. لمطابقة طلبات HTTP وردودها تُستخدم Cache API في المتصفح مباشرة، أو يُحفظ نص الرد في Strata كقيمة قابلة للتحويل.

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

المحوّل متاح في صفحة متصفح مدعوم فيه `window.caches`؛ ولا يعمل التنفيذ الحالي في النطاق العام لـ service worker.

## حدود المنصات {#platform-limits}

الحزمة تخزين مفتاح/قيمة لدى العميل. ولا توفر ذاكرة مؤقتة مشتركة على الخادم ولا تخزين SQLite في Node. وفي تطبيق Capacitor، تُسجَّل المحوّلات الأصلية قبل اختيار `sqlite` أو `preferences`؛ التفاصيل في [دليل Capacitor](../platforms/capacitor.md).

## انظر أيضًا {#see-also}

- [دليل TTL](../features/ttl.md)
- [محوّل Cache](../../api/adapters/web/cache.md)
- [قياس عمل التخزين](../../examples/performance.md)
