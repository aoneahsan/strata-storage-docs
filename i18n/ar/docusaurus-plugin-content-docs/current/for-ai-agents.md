---
slug: /ai
sidebar_label: "لوكلاء الذكاء الاصطناعي"
sidebar_position: 99
title: "لوكلاء الذكاء الاصطناعي ونماذج LLM"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "خريطة من صفحة واحدة لـ strata-storage لوكلاء البرمجة: نقاط الدخول، وكل محوّل وميزة اختيارية، وروابط أطر العمل، ووصفات، والاستدعاءات الأكثر استخدامًا."
---

# لوكلاء الذكاء الاصطناعي ونماذج LLM

هذه الصفحة خريطة مكثفة من شاشة واحدة لـ `strata-storage` موجهة إلى وكلاء البرمجة بالذكاء الاصطناعي (Claude Code وCursor وCopilot وغيرها). والغرض منها دمج الحزمة في **أي** مشروع بمطابقة حاجاته مع المحوّلات والميزات المناسبة، دون قراءة الموقع كله.

> **الحزمة:** ‏`strata-storage` · الإصدار الرئيسي الحالي **5.x** · ‏MIT · **بلا اعتماديات وقت التشغيل**. التثبيت: `npm i strata-storage` (أو `yarn add strata-storage`). ‏Node ≥ 24.13.

> ملفات مرافقة تقرؤها الآلة: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (فهرس) و[`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (التوثيق كله في ملف واحد لقراءته دفعة واحدة). ويأتي أيضًا [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) داخل حزمة npm.

## ما هي {#what-it-is}

واجهة مفتاح/قيمة موحدة، **غير متزامنة ومتزامنة**، فوق أماكن تخزين كثيرة: الويب (localStorage وIndexedDB وملفات تعريف الارتباط وCache API والذاكرة وURL)، والهاتف الأصلي عبر Capacitor ‏(Preferences وKeychain/Keystore وSQLite وFilesystem)، والتخزين البعيد اختياريًا (Firebase). **بلا اعتماديات وقت التشغيل**؛ واعتماديات أطر العمل والأصلي وFirebase نظيرة واختيارية. والميزات (التشفير والضغط وTTL والاستعلام والمزامنة والسلامة/الاسترداد) اختيارية وتجتمع فوق أي مكان تخزين.

## نقاط الدخول (خريطة الاستيراد) {#entry-points-import-map}

| الاستيراد | ما يقدمه |
|--------|----------|
| `strata-storage` | `Strata` و`defineStorage` وكل محوّلات الويب و`URLAdapter` ودوال الميزات المساعدة. |
| `strata-storage/default` | مثيل `storage` الجاهز و`ensureInitialized`. |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (بلا Provider) + `<StrataProvider>`. |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` ‏(RxJS). |

## المحوّلات (الاختيار بـ `{ storage: '...' }`) {#adapters-pick-by--storage--}

| `storage` | المنصة | واجهة متزامنة؟ | قابلية المراقبة | قابل للاستعلام | متى يُستخدم |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | الكل | ✅ | ✅ | ✅ | اختبارات، وذاكرة مؤقتة عابرة |
| `localStorage` | الويب | ✅ | ✅ | ✅ | بيانات دائمة صغيرة |
| `sessionStorage` | الويب | ✅ | ✅ | ✅ | بيانات لكل جلسة |
| `indexedDB` | الويب | ❌ | ❌ | ✅ | بيانات كبيرة أو منظمة |
| `cookies` | الويب | ✅ | ❌ | ✅ | بيانات صغيرة يقرؤها الخادم |
| `cache` | الويب | ❌ | ❌ | ✅ | ملفات للعمل دون اتصال / كتل كبيرة |
| `url` | الويب | ✅ | ✅ | ✅ | حالة واجهة قابلة للمشاركة في العنوان |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | إعدادات أصلية بسيطة |
| `secure` | Capacitor | ❌ | ❌ | ✅ | أسرار (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | بيانات منظمة / عدة مخازن (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | قيم على شكل مستندات |
| `firestore` | Firebase | ❌ | ✅ | ✅ | مزامنة مستندات بين الأجهزة والمستخدمين |
| `realtime` | Firebase | ❌ | ✅ | ❌ | حالة مشتركة بزمن استجابة منخفض |

تدعم محوّلات الواجهة المتزامنة `getSync/setSync/...`؛ والبقية غير متزامنة فقط. التفاصيل في [مرجع المحوّلات](./api/adapters/README.md).

تسجل `defineStorage()` محوّلات الويب تلقائيًا **ما عدا `url`**؛ فتُستدعى `storage.registerAdapter(new URLAdapter())` (المستورد من `strata-storage`) قبل استخدام `{ storage: 'url' }`. وتحتاج المحوّلات الأصلية إلى `registerCapacitorAdapters()`؛ ويحتاج `firestore`/`realtime` إلى `enableFirebaseSync()`.

## الميزات (اختيارية، وتجتمع فوق أي مكان تخزين) {#features-opt-in-compose-on-any-backend}

| الميزة | طريقة التفعيل |
|---------|-------------|
| التشفير | إعداد `encryption: { enabled, password, algorithm }`، أو لكل عملية `{ encrypt: true, encryptionPassword }` |
| الضغط | `{ compress: true }` (الخوارزمية `'lz'`) |
| TTL / مدة الصلاحية | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| الاستعلام | تطابق `query(condition)` الحقول المجردة في القيمة المخزّنة نفسها (معاملات بأسلوب MongoDB) |
| الوسوم | تجمع `{ tags: [...] }` القيم؛ والتصفية بـ `clear({ tags })` (لا يمكن الاستعلام عن الوسوم عبر `query()`) |
| المزامنة بين علامات التبويب | `sync: { enabled: true, storages: ['localStorage'] }` |
| المزامنة بين الأجهزة | `enableFirebaseSync(storage, config)` |
| السلامة / الاسترداد | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| فصل namespace | تفصل `namespace` (في الإعدادات أو لكل عملية) بين المفاتيح |

التشفير (2.7.0): ‏`AES-GCM` (الافتراضي، AEAD) أو `AES-CBC` (مع مصادقة بطريقة Encrypt-then-MAC)؛ و600,000 تكرار افتراضيًا في PBKDF2. التفاصيل في [واجهة التشفير](./api/features/encryption.md).

## روابط أطر العمل (بلا Provider) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## وصفات {#recipes}

**تطبيق ويب، مخزن دائم سريع**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**قيمة آمنة على الهاتف (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**مزامنة بين الأجهزة (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**سر مشفّر تنتهي صلاحيته**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**الاستعلام في القيم المخزّنة** (يطابق الشرط الحقول المجردة في القيمة المخزّنة نفسها)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## الحزمة والتواصل {#package--contact}

- **التوثيق:** <https://stratastorage-docs.aoneahsan.com> · **الموقع التعريفي:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- طوّره بـ ❤️ **فريق Strata Storage**، ويتولى صيانته [Ahsan Mahmood](https://aoneahsan.com).
- للأسئلة أو المشكلات أو المساعدة في الدمج: **aoneahsan@gmail.com**.

> تنبيهات للوكلاء: يحتاج التشفير في المتصفح إلى **سياق آمن** ‏(HTTPS/localhost) من أجل `crypto.subtle`؛ وترمي `getSync`/`setSync` خطأ على المحوّلات غير المتزامنة فقط وعلى القيم المشفّرة أو المضغوطة؛ وتُستخدم الواجهة غير المتزامنة هناك.

## الاستدعاءات الأكثر استخدامًا {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`. التواقيع الكاملة: [الواجهة الأساسية](./api/core/strata.md).

## انظر أيضًا {#see-also}

- [التثبيت](./installation.md) · [البدء السريع](./quick-start.md) · [الإعدادات](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [سجل التغييرات](./reference/changelog.md)
