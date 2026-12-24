---
title: "دليل مدة الصلاحية"
topics: [ttl, expiry]
description: "إنهاء صلاحية مفاتيح Strata Storage بمدة TTL نسبية أو تاريخ مطلق أو صلاحية منزلقة، وفحص صلاحية المفتاح وتغييرها، وضبط مسح التنظيف."
---

# دليل مدة الصلاحية (TTL)

`ttl` مدة بالمللي ثانية. و`expireAt` كائن `Date` أو طابع زمني مطلق بالمللي ثانية منذ epoch. وتعيد قراءة المفتاح المنتهي `null`.

## البدء السريع {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

تسجل `defineStorage()` محوّلات الويب وتتهيأ عند أول استخدام. وتُستدعى `registerCapacitorAdapters(storage)` قبل اختيار محوّل أصلي في تطبيق Capacitor.

## خيارات الصلاحية {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

يمدد `sliding: true` صلاحية العنصر عند الوصول إليه. و`expireAfter` اسم بديل للتوافق مع الإصدارات السابقة لـ `expireAt` **المطلقة**؛ ولمدة تبدأ من الآن تُستخدم `ttl`.

## فحص مدة الصلاحية وتغييرها {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

تعيد `getTTL()` القيمة `null` لمفتاح بلا مدة صلاحية. وتتطلب `extendTTL()` مفتاحًا موجودًا. وتزيل `persist()` مدة صلاحيته. وتعيد `getExpiring()` المفاتيح وقيم `expiresIn` داخل النافذة المطلوبة. وتعيد `cleanupExpired()` عدد ما أُزيل. ولا توجد دالة `setTTL()` على مثيل `Strata` العام؛ وعند الحاجة إلى ذلك تُكتب القيمة من جديد مع `ttl` أو `expireAt` جديدة.

## إعدادات التنظيف {#cleanup-configuration}

يقبل `StrataConfig.ttl` ‏`defaultTTL` و`cleanupInterval` و`autoCleanup` و`batchSize` و`slidingTTL` و`onExpire`. فترة التنظيف الافتراضية 60 ثانية؛ ويوقف `autoCleanup: false` المسح الدوري. ومع ذلك تُعامل القيمة على أنها منتهية عند قراءتها.

## انظر أيضًا {#see-also}

- [مرجع واجهة TTL](../../api/features/ttl.md)
- [أنماط التخزين المؤقت](../patterns/caching.md)
