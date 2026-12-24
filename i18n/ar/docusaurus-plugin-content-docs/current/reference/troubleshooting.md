---
title: "استكشاف أخطاء Strata Storage وإصلاحها"
topics: [troubleshooting, capacitor]
description: "حل مشكلات Strata Storage: التثبيت وتحذيرات الاعتماديات النظيرة، وأخطاء وقت التشغيل، ومشكلات المتصفح وiOS وAndroid، والبطء، وفقدان البيانات، وTypeScript."
---

# استكشاف الأخطاء وإصلاحها

مشكلات شائعة عند استخدام Strata Storage وحلولها.

## جدول المحتويات {#table-of-contents}

- [مشكلات التثبيت](#installation-issues)
- [أخطاء وقت التشغيل](#runtime-errors)
- [مشكلات خاصة بالمنصات](#platform-specific-issues)
- [مشكلات الأداء](#performance-issues)
- [مشكلات دوام البيانات](#data-persistence-issues)
- [مشكلات TypeScript](#typescript-issues)

## مشكلات التثبيت {#installation-issues}

### الحزمة غير موجودة {#package-not-found}

**المشكلة**: يفشل `npm install strata-storage` بخطأ عدم العثور على الحزمة.

**الحل**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### تحذيرات الاعتماديات النظيرة {#peer-dependency-warnings}

**المشكلة**: تحذيرات من اعتماديات نظيرة مفقودة.

**الحل**: الاعتماديات النظيرة اختيارية. لا يُثبَّت منها إلا المطلوب:

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### أخطاء البناء أثناء التثبيت {#build-errors-during-installation}

**المشكلة**: أخطاء في بناء الوحدة الأصلية على iOS/Android.

**الحل**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## أخطاء وقت التشغيل {#runtime-errors}

### "Storage not initialized" {#storage-not-initialized}

**المشكلة**: مثيل `Strata` منشأ يدويًا بلا محوّلات مسجلة، أو المحوّل المطلوب غير متاح.

**الحل**: استخدام `defineStorage()` لمحوّلات الويب القياسية. وهي تتهيأ عند أول استخدام:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### ظهور "Failed to get key … is not valid JSON" في وحدة التحكم {#failed-to-get-key--is-not-valid-json-in-the-console}

**العَرَض.** عند كل تحميل للصفحة، يظهر واحد أو أكثر من:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**أُصلح في 2.9.0، والحل هو الترقية.** ‏`yarn up strata-storage` (أو `npm i strata-storage@latest`). لا تغيير في الشيفرة ولا ترحيل: تبقى المفاتيح في مكانها تمامًا.

**ما الذي كان يحدث.** تتشارك `localStorage` و`sessionStorage` مع كل سكربت آخر على الأصل، وكانت بادئة المفاتيح في محوّلات الويب فارغة قبل 3.0.0، فكان فحص الاسم في المحوّل يطابق كل مفتاح على الأصل، بما فيها مفاتيح الأطراف الثالثة. ثم كان يحلل كلًا منها كـ JSON ويبلّغ عن الفشل بمستوى `error`. و`_cltk` هو مفتاح الجلسة في Microsoft Clarity؛ والسبب في العادة وسم تحليلات، لا شيفرة التطبيق. وكان من يوجّه المسجّل لديه إلى Sentry يتلقى بلاغًا لكل مفتاح لغيره مع كل مسح.

وترتبت على ذلك نتيجتان أخريان أغلقهما الإصلاح نفسه: كانت `keys()` تعيد مفاتيح لم تكتبها المكتبة قط، وكان مسح TTL قادرًا على **حذف** مفتاح لغيره إذا صادف أن حمل JSON فيه `expires` منتهية.

**بعد 2.9.0** لا يعد المحوّل المفتاح ملكًا له إلا عندما تكون القيمة المخزّنة غلاف `StorageValue`. وتُتخطى مفاتيح الغير بصمت؛ فالقيمة التي ليست لنا دليل على أن المفتاح يخص غيرنا، لا خطأ. ولمعرفة ما يجري تخطيه:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**إذا تعذرت الترقية الآن**، يُرفع الحد الأدنى لمستوى السجل ليُحجب ناتج `error` (`setLogLevel('silent')`، مع ملاحظة أن ذلك يُسكت الأخطاء الحقيقية أيضًا)، أو يُنشأ `Strata` مباشرة ولا تُسجَّل إلا المحوّلات المستخدمة. ولا حاجة إلى أي منهما في 2.9.0.

### "Operation 'subscribe' is not supported by indexedDB adapter" {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**العَرَض.** ترمي `storage.subscribe(cb)` بلا خيارات خطأ، وكثيرًا ما توقف إقلاع التطبيق معها:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**أُصلح في 2.9.0، والحل هو الترقية.** كانت الصيغة غير المحددة توزع الاشتراك على كل محوّل مسجل، ولا تستطيع `indexedDB` و`cookies` و`cache` إرسال أحداث التغيير، فكانت الصيغة الموثّقة «سماع كل المحوّلات» تفشل على أي مثيل افتراضي. وتُتخطى الآن أماكن التخزين التي لا يمكن مراقبتها، فيرتبط المراقب بما يستطيع الكلام منها.

**حل بديل قبل 2.9.0** (لا يزال صالحًا، وهو أدق عندما يهم مكان تخزين واحد فقط):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**المشكلة**: تجاوز حصة التخزين في المتصفح.

**الحل**: تتسع `localStorage` و`sessionStorage` لنحو 5 MB لكل أصل. توضع القيم الأكبر في IndexedDB، ويُزال ما انتهت صلاحيته قبل المحاولة من جديد:

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**المشكلة**: فشل التشفير أو فك التشفير.

**الحل**:

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**المشكلة**: محوّل التخزين المطلوب غير متاح.

**الحل**:

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## مشكلات خاصة بالمنصات {#platform-specific-issues}

### مشكلات متصفح الويب {#web-browser-issues}

#### وضع التصفح الخاص {#privateincognito-mode}

**المشكلة**: لا يعمل التخزين في وضع التصفح الخاص.

**الحل**: استخدام محوّل الذاكرة بديلًا احتياطيًا:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### ‏localStorage معطّل في Safari {#safari-localstorage-disabled}

**المشكلة**: ‏localStorage معطّل في إعدادات الخصوصية في Safari.

**الحل**: البديل الاحتياطي التلقائي مدمج، ويمكن ضبطه يدويًا:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### مشكلات الأصول المختلفة {#cross-origin-issues}

**المشكلة**: يتعذر الوصول إلى التخزين من أصل مختلف.

**الحل**: يفصل المتصفح تخزين كل أصل عن غيره. تُمرر القيمة بـ `postMessage`، مع تسمية الأصل المرسل إليه، والتحقق من أصل ما يُستلم:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### مشكلات iOS {#ios-issues}

#### فشل قراءة Keychain بعد إعادة التشغيل {#keychain-read-fails-after-a-restart}

**المشكلة**: يرمي محوّل `secure` الخطأ `StorageReadError` على iOS.

**الحل**: لا يمكن قراءة عناصر Keychain حتى يُفتح قفل الجهاز مرة واحدة بعد إعادة تشغيله. وإذا كان التطبيق يعمل في الخلفية، تُعاد المحاولة عند عودته إلى الواجهة. ولا يصح فهم الخطأ على أنه «لا شيء مخزّن». ولا يطلب Strata إذن Face ID، فلا يحتاج `Info.plist` إلى إدخال له.

#### فقدان البيانات بعد تحديث التطبيق {#data-lost-after-app-update}

**المشكلة**: تختفي البيانات بعد تحديث التطبيق.

**الحل**: قد يمسح النظام القيم المحفوظة في تخزين WebView نفسه. في التطبيق الأصلي، يُحفظ ما يجب أن يدوم في محوّل أصلي:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### تعذر فتح قاعدة بيانات SQLite {#sqlite-database-cant-be-opened}

**المشكلة**: يتعذر إنشاء قاعدة بيانات SQLite أو الوصول إليها.

**الحل**: ينشئ Strata قاعدة البيانات في مجلد مستندات التطبيق، فلا يوجد مسار يُضبط. يُشغَّل `npx cap sync`، ويُعاد بناء التطبيق، وتُقرأ الرسالة الأصلية في الخطأ.

### مشكلات Android {#android-issues}

#### فشل تشفير SharedPreferences {#sharedpreferences-encryption-fails}

**المشكلة**: يرمي محوّل `secure` خطأ.

**الحل**: يتطلب Strata Storage 5.x ‏Android API 26 أو أحدث. يُفحص إصدار Android الذي يعمل عليه التطبيق المثبّت وقيمة `minSdk` المدمجة، ثم يُفحص الاستثناء الأصلي من محوّل secure. ولا ينبغي إعادة محاولة كتابة بيانات حساسة عبر محوّل غير مشفّر.

إذا قال `StorageReadError` إن البيانات شُفّرت بمفتاح "not on this device"، فقد استُعيدت بيانات التطبيق من نسخة احتياطية؛ ولا ينسخ Android المفتاح احتياطيًا أبدًا. تُستدعى `await storage.clear({ storage: 'secure' })`، ثم يُطلب من الشخص تسجيل الدخول من جديد.

#### قاعدة بيانات SQLite مقفلة {#sqlite-database-locked}

**المشكلة**: خطأ يفيد بأن قاعدة البيانات مقفلة.

**الحل**: يُنشأ مثيل واحد ويُستورد حيثما لزم:

```typescript
// storage.ts
export const storage = defineStorage();
```

## مشكلات الأداء {#performance-issues}

### بطء الكتابة {#slow-writes}

**المشكلة**: كتابة البيانات بطيئة.

**الحل**: تُبدأ الكتابات المستقلة معًا، ويُوقف الضغط للقيم الصغيرة:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### بطء القراءة {#slow-reads}

**المشكلة**: قراءة البيانات بطيئة.

**الحل**: تُقرأ المفاتيح المستقلة معًا، وتُحفظ القيمة كثيرة القراءة في حالة التطبيق نفسه. ويقرأ الاستعلام كل سجل في المخزن، فتُستخدم `get()` عندما يكون المفتاح معروفًا:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### استهلاك كبير للذاكرة {#high-memory-usage}

**المشكلة**: يستهلك التطبيق ذاكرة كثيرة.

**الحل**: يُعطى محوّل الذاكرة حدًا بالبايت، وتُحفظ القيم الكبيرة في IndexedDB أو SQLite:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## مشكلات دوام البيانات {#data-persistence-issues}

### البيانات لا تبقى {#data-not-persisting}

**المشكلة**: تختفي البيانات بعد إعادة تحميل الصفحة.

**الحل**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### فقدان البيانات بعد تحديث المتصفح {#data-lost-after-browser-update}

**المشكلة**: يمسح تحديث المتصفح التخزين.

**الحل**: استخدام أكثر من مكان تخزين:

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### لا تنتهي صلاحية البيانات مع TTL {#ttl-not-expiring-data}

**المشكلة**: لا تُزال البيانات تلقائيًا بعد انتهاء TTL.

**الحل**: التأكد من تفعيل تنظيف TTL:

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## مشكلات TypeScript {#typescript-issues}

### أخطاء الأنواع {#type-errors}

**المشكلة**: أخطاء أنواع في TypeScript.

**الحل**:

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### تعريفات أنواع مفقودة {#missing-type-definitions}

**المشكلة**: أخطاء استيراد أو أنواع مفقودة.

**الحل**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### أنواع تكامل أطر العمل {#framework-integration-types}

**المشكلة**: أخطاء أنواع في React/Vue/Angular.

**الحل**:

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## إذا استمرت المشكلات {#still-having-issues}

إذا لم تُحل المشكلة بعد:

1. **مراجعة الأسئلة الشائعة**: [الأسئلة الشائعة](./faq.md)
2. **تصفح التوثيق**: [التوثيق](https://stratastorage-docs.aoneahsan.com)
3. **تفعيل وضع التصحيح**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **التواصل معنا**: [الإبلاغ عن مشكلة](https://stratastorage.aoneahsan.com/contact)

عند الإبلاغ عن مشكلة، يُرجى ذكر:
- إصدار Strata Storage
- المنصة (web/iOS/Android)
- إصدار المتصفح أو نظام التشغيل
- أصغر شيفرة تعيد إنتاج المشكلة
- رسائل الأخطاء وتتبع المكدس
- ما جرت تجربته حتى الآن

## الحصول على المساعدة {#getting-help}

- **التواصل / الإبلاغ عن مشكلة**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **التوثيق**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **البريد الإلكتروني**: aoneahsan@gmail.com
