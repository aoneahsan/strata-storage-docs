---
sidebar_position: 3
title: "البدء السريع: كتابة قيمة وقراءتها"
sidebar_label: "البدء السريع"
description: "تثبيت Strata Storage، ثم كتابة أول قيمة وقراءتها وإزالتها بمحوّلات الويب المدمجة، وضبط مثيل واحد للتطبيق، ثم اختيار الدليل المناسب."
---

# البدء السريع

تحتاج أول `set()` إلى محوّل متاح. يسجل مثيل `storage` في `strata-storage/default` محوّلات الويب القياسية ويتهيأ عند أول استخدام. ولا حاجة إلى إنشائه أو تهيئته.

<a id="install"></a>
## 📦 التثبيت {#install}

```bash
yarn add strata-storage
```

الحزمة بصيغة ESM فقط وتتطلب [Node 24.13 أو أحدث](https://github.com/aoneahsan/strata-storage/blob/main/package.json) في أدوات البناء. وهي بلا اعتماديات وقت التشغيل. وتكاملات React وVue وAngular وFirebase وCapacitor مسارات استيراد فرعية اختيارية لها متطلباتها من الاعتماديات النظيرة.

<a id="write-and-read-a-value"></a>
## 🛠️ كتابة قيمة وقراءتها {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

ترتيب التفضيل الافتراضي هو `localStorage` ثم `indexedDB` ثم `sessionStorage` ثم `memory`. ويسجل المثيل أيضًا `cookies` و`cache`؛ وتشمل `keys()` و`clear()` و`size()` بلا خيار تخزين كل المحوّلات المسجلة. وتستمع `subscribe()` إلى المحوّلات المسجلة التي تدعم أحداث التغيير. ومحوّل URL مصدَّر لكن يجب تسجيله صراحةً. ينبغي قراءة [اختيار مكان التخزين](/configuration#storage-selection) قبل استدعاء `clear()` واسعة.

تعيد `get<T>()` القيمة `T | null` عند تحديد `T`؛ ومن دونه تكون النتيجة `unknown | null`. يصف معامل النوع البيانات لـ TypeScript. ولا يتحقق من البيانات المخزّنة وقت التشغيل.

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ ضبط مثيل واحد للتطبيق {#configure-one-instance-for-your-app}

تُستخدم `defineStorage()` عند الحاجة إلى ترتيب محوّلات مختلف أو مجموعة ميزات أخرى. وهي تسجل محوّلات الويب القياسية وتتهيأ عند أول استخدام، مثل `storage` تمامًا.

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

تحدد `defaultStorages` ترتيب التفضيل؛ و**لا** تحد من المحوّلات المسجلة. لاستبعاد محوّل تُستخدم `adapters: { <name>: false }` في الإعدادات. وتشرح [الإعدادات](/configuration) خيارات المحوّلات وبادئة المفتاح `strata:` التي يستخدمها `localStorage` و`sessionStorage` منذ 3.0.

<a id="choose-a-framework-or-native-guide"></a>
## 📱 اختيار دليل إطار عمل أو دليل أصلي {#choose-a-framework-or-native-guide}

تعمل الواجهة الأساسية بلا Provider. ومع إطار عمل، يُنشأ مثيل بـ `defineStorage()` ويُربط به:

- [React](/examples/frameworks/react): ربط الخطافات بـ `createStrataHooks()`.
- [Vue](/examples/frameworks/vue): ربط الدوال التركيبية بـ `createStrataComposables()`.
- [Angular](/examples/frameworks/angular): توفير مثيل عبر `provideStrata()`.

على iOS وAndroid، تُسجَّل محوّلات Capacitor، ويُشغَّل `yarn cap sync`، ويُتحقق من القراءة والكتابة على جهاز. فاختبار المتصفح لا يجرّب Keychain ولا تشفير Android Keystore ولا SQLite ولا نظام الملفات الأصلي. الخطوات في [دليل التحقق على الجهاز](/guides/platforms/device-verification).

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ استكشاف أدلة الميزات وحدودها {#explore-feature-guides-and-limits}

- [التشفير](/guides/features/encryption) و[الضغط](/guides/features/compression) اختياريان ويستخدمان الواجهة غير المتزامنة.
- تدعم [مدة الصلاحية](/api/features/ttl) ‏TTL مطلقة أو منزلقة.
- تصفّي [الاستعلامات](/guides/features/queries) القيم المخزّنة؛ ويبقى Strata Storage تخزين مفتاح/قيمة لدى العميل، لا قاعدة بيانات متعددة المستخدمين.
- ينقل [ترحيل بادئة المفتاح](/configuration#key-prefix) مفاتيح 2.x المؤهلة في `localStorage` و`sessionStorage` عند قراءتها، لا في مسح جماعي.
- إذا كان تطبيق متصفح واحد لا يحتاج إلا إلى `localStorage`، فيُستخدم مباشرة.

<a id="api-reference"></a>
## ➡️ مرجع API {#api-reference}

في [مرجع API](/api/core/strata) عقود الدوال والخيارات، وفي [أمثلة الاستخدام الأساسي](/examples/basic-usage) كتابة ثم قراءة أخرى للتجربة.
