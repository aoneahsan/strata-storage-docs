---
description: "تخزين بيانات JSON مؤقتًا مع Strata Storage وترك TTL تزيل القديم: ذاكرة مؤقتة تُملأ عند القراءة، وإبطال عائلة مفاتيح، وقياس الفائدة منها."
---

# أمثلة إدارة التخزين المؤقت

لا تفيد الذاكرة المؤقتة إلا عندما يمكن تعويض القيمة الغائبة. تخزّن هذه الأمثلة بيانات JSON مؤقتًا في محوّل متصفح وتترك TTL تزيل العناصر القديمة. يخزّن محوّل Cache في Strata بيانات مفتاح/قيمة قابلة للتحويل إلى JSON؛ وهو ليس ذاكرة `Request`/`Response` المؤقتة في المتصفح.

## ذاكرة مؤقتة تُملأ عند القراءة {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

نقطة النهاية وشكل الرد من شأن التطبيق. ينبغي التحقق من رد الخادم قبل الوثوق به، وعرض خطأ إذا فشلت القراءة من الشبكة أو الكتابة المحلية. وقد يكون الملف الشخصي المخزّن مؤقتًا قديمًا حتى تنتهي TTL؛ فتُختار TTL تناسب البيانات.

## إبطال عائلة مفاتيح {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

تقبل `clear()` مرشّحات مثل `prefix` و`pattern` و`olderThan`. ولا تقبل دالة `filter`. ولفحص المفاتيح أولًا، تُستخدم `storage.keys(/^profile:/, { storage: 'indexedDB' })`.

## قياس الذاكرة المؤقتة {#measure-your-cache}

تحوي نتيجة `query()` ‏`{ key, value }`، لا بيانات TTL الوصفية. فلا تستطيع بيان عدد العناصر المخزّنة المنتهية. إذا كان هذا المقياس مهمًا، ينبغي عدّ مرات وجود القيمة وغيابها داخل التطبيق. ولتقدير الحجم بالبايت، تعطي `storage.size(true)` مجاميع كل محوّل؛ وينبغي اختبار ناتجها على المحوّل وبيئة التشغيل المستهدفين بدل افتراض سعة أو زمن استجابة ثابتين.

لتخزين كائنات HTTP `Response` مؤقتًا في service worker، تُستخدم Cache API في المتصفح مباشرة. فمحوّل Cache في Strata يتطلب حاليًا `window` ولا يعمل في نطاق service worker.
