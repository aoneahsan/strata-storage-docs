---
title: "مدة صلاحية القيم المحلية"
topics: [examples, ttl]
description: "أمثلة مدة الصلاحية في Strata Storage: ‏TTL نسبية ومطلقة، وصلاحية منزلقة، وفحص صلاحية المفتاح أو تغييرها؛ وهي ليست قاعدة لجلسة الخادم."
---

# مدة صلاحية القيم المحلية

تمنح TTL القيمة المخزّنة موعد انتهاء. يعيد Strata القيمة `null` بعد ذلك الموعد ويستطيع تنظيف السجلات المنتهية من المحوّلات. ومدة الصلاحية قاعدة لذاكرة مؤقتة محلية، لا جلسة على الخادم ولا حدًا للصلاحيات.

- [صلاحية نسبية ومطلقة](#expiry)
- [صلاحية منزلقة](#sliding)
- [فحص مدة الصلاحية وتغييرها](#inspect)

<a id="expiry"></a>
## ⏱️ صلاحية نسبية ومطلقة {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` مدة بالمللي ثانية تبدأ من الكتابة. و`expireAt` كائن `Date` في المستقبل أو طابع زمني بالمللي ثانية منذ epoch. ولا تنشئ `expireAt` الماضية صلاحية مستقبلية؛ فيُستخدم تعبير نسبي عندما ينبغي أن يظل المثال صالحًا في العام القادم.

<a id="sliding"></a>
## 🔄 صلاحية منزلقة {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

مع `slidingTTL` و`defaultTTL` مضبوطة، تجدد كل قراءة ناجحة لقيمة لم تنته مدة صلاحيتها. ولا يوفر العلم `sliding: true` في الكتابة وحده المدة التي تحتاجها قراءة لاحقة لتمديدها.

<a id="inspect"></a>
## 🔎 فحص مدة الصلاحية وتغييرها {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

تعيد `getTTL()` القيمة `null` لمفتاح بلا مدة صلاحية أو لمفتاح غير موجود. وتعيد `getExpiring()` ‏`{ key, expiresIn }`، لا `{ key, ttl }`. وتضيف `extendTTL()` وقتًا إلى الصلاحية الحالية؛ وتزيل `persist()` مدة الصلاحية، لكن قيمة الذاكرة تختفي مع ذلك عند إعادة التحميل. وتُشغَّل `cleanupExpired(options)` عندما يلزم إزالة السجلات المنتهية فورًا بدل انتظار قراءة أو تنظيف مجدول.

الإعدادات وسلوك المحوّلات في [دليل TTL](../guides/features/ttl.md).
