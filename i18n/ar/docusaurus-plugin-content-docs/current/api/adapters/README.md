---
description: "مقارنة محوّلات Strata Storage: أين يحفظ كل منها القيم، وأي منصة تستطيع قراءتها، وحدود القدرات التي ينبغي التحقق منها قبل الاختيار."
---

# محوّلات التخزين

يقدم Strata Storage عمليات المفتاح/القيمة نفسها فوق أنظمة تخزين مختلفة. والمحوّل المختار هو الذي يحدد مكان القيم والمنصة القادرة على قراءتها.

## خريطة المحوّلات {#adapter-map}

| المحوّل | مكان عمله | ما الذي يخزّنه | الإعداد |
|---|---|---|---|
| [Memory](./web/memory.md) | بيئة تشغيل JavaScript | قيم مؤقتة تُمحى عند إعادة التحميل | ضمن مجموعة الويب الافتراضية |
| [LocalStorage](./web/localstorage.md) | صفحة المتصفح | قيم دائمة لأصل واحد | ضمن مجموعة الويب الافتراضية |
| [SessionStorage](./web/sessionstorage.md) | صفحة المتصفح | قيم لجلسة علامة تبويب واحدة | ضمن مجموعة الويب الافتراضية |
| [IndexedDB](./web/indexeddb.md) | صفحة المتصفح | بيانات مفتاح/قيمة دائمة | ضمن مجموعة الويب الافتراضية |
| [Cookies](./web/cookies.md) | صفحة المتصفح | قيم صغيرة في ملفات تعريف الارتباط في المتصفح | ضمن مجموعة الويب الافتراضية |
| [Cache](./web/cache.md) | صفحة المتصفح | بيانات مفتاح/قيمة قابلة للتحويل إلى JSON، قائمة على Cache API | ضمن مجموعة الويب الافتراضية |
| [URL](./web/url.md) | صفحة المتصفح | حالة واجهة صغيرة قابلة للمشاركة في الاستعلام أو hash | تسجيل `URLAdapter` صراحةً |
| [Preferences](./capacitor/preferences.md) | Capacitor على iOS/Android | تفضيلات التطبيق الأصلية | تسجيل محوّلات Capacitor |
| [Secure](./capacitor/secure.md) | Capacitor على iOS/Android | قيم عبر Keychain أو تشفير Android Keystore | تسجيل محوّلات Capacitor |
| [SQLite](./capacitor/sqlite.md) | Capacitor على iOS/Android | بيانات مفتاح/قيمة في SQLite الأصلية | تسجيل محوّلات Capacitor |
| [Filesystem](./capacitor/filesystem.md) | Capacitor على iOS/Android | ملف JSON واحد لكل مفتاح | تسجيل محوّلات Capacitor |

تختلف حصة المتصفح وحدود التخزين الأصلي وزمن الاستجابة حسب المتصفح والجهاز وحجم البيانات والعملية. لا يَعِد الجدول بسعة أو بقياس أداء. ينبغي اختبار مسار القراءة على كل منصة تُنشر عليها؛ ويبقى [التحقق على الجهاز](../../guides/platforms/device-verification.md) مطلوبًا للمحوّلات الأصلية.

## اختيار محوّل {#choose-an-adapter}

تسجل `defineStorage()` مجموعة المتصفح القياسية وتتهيأ عند أول عملية. وبلا خيار `storage` صريح، يجرب Strata قائمة `defaultStorages` المضبوطة بالترتيب ويستخدم أول محوّل مسجل ومتاح. ولا يرتب المحوّلات حسب السرعة أو الموثوقية أو السعة.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

لاستهداف محوّل بعينه، يُمرر اسمه. وتُجرَّب قائمة البدائل الاحتياطية بالترتيب المختار:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

ينبغي تسجيل المحوّلات الأصلية قبل اختيار `preferences` أو `secure` أو `sqlite` أو `filesystem`:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

يحتاج المثال الأصلي إلى بيئة تشغيل Capacitor وإلى التحقق على الجهاز. يستخدم محوّل Secure إمكانات المنصة، لكن خيارات Strata العامة لا تطلب مصادقة حيوية ولا تعد بمفاتيح مدعومة بالعتاد. ولا يصح اعتبار اختبار في المتصفح دليلًا على السلوك الأصلي.

## حدود القدرات {#capability-boundary}

تقدم واجهة Strata عمليات المفتاح/القيمة. ويستخدم محوّلا IndexedDB وSQLite نظامي التخزين تحتهما، لكن Strata لا يتيح معاملات قاعدة البيانات الأصلية أو الفهارس أو SQL الخام عبر `storage`. عند الحاجة إلى هذه الميزات، تُستخدم واجهة المنصة مباشرة. ويخزّن محوّل Cache قيمًا قابلة للتحويل إلى نص، لا كائنات `Request`/`Response` ولا ذاكرات طلبات service worker المؤقتة؛ ولتلك المهام تُستخدم Cache API في المتصفح مباشرة.

تعيد `storage.getCapabilities(name)` القدرات التي يعلنها المحوّل بعد تسجيله. تصف أعلام القدرات واجهة المحوّل؛ ولا تغني عن فحص التوفر وقت التشغيل ولا عن اختبار كتابة ثم قراءة.

لتنفيذ محوّل مخصص وتسجيله، يفيد [دليل المحوّلات المخصصة](../../guides/advanced/custom-adapters.md). ولمحوّلات Firebase الاختيارية، يفيد [دليل Firebase](../../guides/platforms/firebase.md)، مع اختيارها صراحةً بعد الإعداد.
