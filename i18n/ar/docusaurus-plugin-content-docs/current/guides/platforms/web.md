---
description: "Strata Storage في المتصفح: البدء بمثيل جاهز، ومتابعة التغييرات بين علامات التبويب، والعمل إلى جانب service worker، والتعامل مع الحصة والدوام."
---

# دليل منصة الويب

تقدم محوّلات المتصفح في Strata Storage واجهة مفتاح/قيمة واحدة فوق عدة مخازن في المتصفح. ويبقى المحوّل المختار هو الذي يحدد الدوام والحصة والتوفر.

## البدء بمثيل جاهز للمتصفح {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

تسجل `defineStorage()` ‏memory وlocalStorage وsessionStorage وIndexedDB وملفات تعريف الارتباط ومحوّل Cache. وتتهيأ عند أول استخدام. وبلا خيار `storage` صريح، يجرب Strata ‏`defaultStorages` بالترتيب ويستخدم أول محوّل مسجل ومتاح؛ ولا يقيس الأسرع ليختاره.

لاختيار مكان تخزين عن قصد:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

يعتمد توفر تخزين الويب وحصته على المتصفح وإعدادات التخزين ووضع التصفح والجهاز. ينبغي اختبار كل متصفح مستهدف وكتابة ثم قراءة بعد إعادة التحميل. وتبيّن [خريطة المحوّلات](../../api/adapters/README.md) ما يخزّنه كل محوّل.

## التغييرات بين علامات التبويب {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

لا تجعل الإشعارات بين علامات التبويب الكتابة ذرية بينها. تُستخدم خدمة على خادم أو بروتوكول تنسيق للعمليات التي يجب ألا تتكرر.

## ‏Service workers {#service-workers}

يتطلب محوّل Cache في Strata وجود `window`، وهو لبيانات مفتاح/قيمة قابلة للتحويل إلى JSON في صفحات المتصفح. وليس هو واجهة تخزين الطلبات والردود المؤقتة داخل service worker. تُستخدم Cache API في المتصفح لهيكل التطبيق أو ردود HTTP في ذلك النطاق:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

ينبغي اختيار إصدار للذاكرة المؤقتة وسياسة تحديث تناسبان التطبيق. لا يعرض المثال إلا التثبيت، ولا يوفر بديلًا احتياطيًا دون اتصال ولا مسار تحديث.

## الحصة والتخزين الدائم {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` طلب إذن من المتصفح، لا ضمان لبقاء بيانات IndexedDB أو Cache بعد كل ما يفعله المستخدم. ينبغي معالجة فشل الكتابة والاحتفاظ بمسار استرداد للبيانات المهمة.

لصندوق صادر في التطبيق، يفيد [مثال العمل دون اتصال](../../examples/offline-support.md). ويجب أن يزيل الخادم تكرار العمليات المعاد إرسالها.
