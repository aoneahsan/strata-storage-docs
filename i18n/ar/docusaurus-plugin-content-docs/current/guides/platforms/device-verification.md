---
title: "التحقق من التخزين الأصلي على الجهاز"
topics: [capacitor, ios, android, testing]
description: "التحقق من محوّلات Strata Storage الأصلية في تطبيق iOS أو Android مثبّت: إعداد التطبيق المضيف على Capacitor 9، والمزامنة، وفحوص الكتابة والقراءة وإعادة التشغيل."
---

# فحص التخزين الأصلي على جهاز

> **الجمهور:** مؤلف الحزمة (أو مساهم لديه Xcode وAndroid Studio).
>
> **الغرض:** تغطي فحوص الجودة (typecheck + build + lint) طبقة JS/TS لكنها لا تصل إلى الجسر الأصلي. وكل تغيير في شيفرة iOS بلغة Swift أو شيفرة Android بلغة Java يجب التحقق منه يدويًا على محاكٍ أو جهاز حقيقي. يعطي هذا الدليل الخطوات بالضبط والنتائج المتوقعة حتى لا يفوت شيء.
>
> **يغطي 5.x:** تطبيقًا مضيفًا على Capacitor 9 مع Android API 26 أو أحدث وcompile SDK 37، أو iOS 16 أو أحدث.

---

## المحتويات {#contents}

1. [لماذا لا يمكن أتمتة التحقق الأصلي](#1-why-native-verification-cannot-be-automated)
2. [إعداد التطبيق المضيف](#2-host-app-setup)
3. [مصفوفة الاختبار](#3-test-matrix)
   - [3.1 ‏Preferences ‏(UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 ‏Secure ‏(Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 ‏SQLite](#33-sqlite)
   - [3.4 ‏Filesystem](#34-filesystem)
   - [3.5 ‏`isAvailable` لكل نوع تخزين](#35-isavailable-per-storage-type)
4. [قائمة المتوقع مقابل الفعلي](#4-expected-vs-actual-checklist)
5. [استكشاف الأخطاء وإصلاحها](#5-troubleshooting)

---

## 1. لماذا لا يمكن أتمتة التحقق الأصلي {#1-why-native-verification-cannot-be-automated}

يحوّل جسر Capacitor كل استدعاء من JavaScript إلى دالة أصلية مسجلة في `StrataStoragePlugin.m`. وفي أي بيئة ويب أو Node تعيد `isCapacitor()` القيمة `false` ويذهب كل استدعاء `StrataStorage.*` إلى البديل الاحتياطي للويب؛ ولا سبيل إلى تشغيل بيئة iOS أو Android خارج جهاز حقيقي أو محاكٍ.

وهذا يعني أن أربعة أمور لا يمكن التحقق منها خارج جهاز حقيقي:

- **تعدد مخازن SQLite**: هل ينتج مثيلا `SqliteAdapter` بقيم `database`/`table` مختلفة جدولين منفصلين فعليًا على القرص.
- **شكل القيمة بعد كتابة ثم قراءة**: هل تعيد `get` الأصلية غلاف `StorageValue` كاملًا (مع `created` و`updated` و`expires` و`tags` و`metadata`) لا القيمة الداخلية وحدها.
- **`size(true)`**: هل يملأ الجانب الأصلي التفصيل بالبايت في `detailed.keys / values / metadata`.
- **Filesystem**: هل تقع القراءة والكتابة فعلًا في مجلد مستندات التطبيق على المنصتين.

الماكرو CAP_PLUGIN في `StrataStoragePlugin.m` هو نقطة التسجيل: إذا غابت دالة عن تلك القائمة، يعيد كل استدعاء لها من JS القيمة `undefined` بصمت. تُفحص تلك القائمة أولًا كلما بدت دالة غير متاحة.

---

## 2. إعداد التطبيق المضيف {#2-host-app-setup}

يلزم تطبيق Capacitor يدرج `strata-storage` كاعتمادية محلية. والتطبيق التجريبي في `example-apps/demo-app/` هو الاختيار المعتمد. ولمن يفضّل تطبيقًا جديدًا نظيفًا، تنشئ الخطوات أدناه واحدًا من الصفر.

### 2.1 إنشاء تطبيق Capacitor مضيف (أو إعادة استخدام واحد) {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 الإشارة إلى البناء المحلي لـ strata-storage {#22-point-to-your-local-build-of-strata-storage}

تُبنى الحزمة أولًا، ثم يُستخدم مرجع `file:` ليرى التطبيق المضيف الشيفرة الأصلية نفسها.

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 إضافة المنصات الأصلية (تُتخطى إن كانت موجودة) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 المزامنة {#24-sync}

يجب تشغيل المزامنة كلما أُعيد بناء `strata-storage` أو عُدّل أي ملف أصلي.

```bash
npx cap sync ios
npx cap sync android
```

تنسخ `cap sync` حزمة JS المبنية والإضافة الأصلية إلى مشروعي Xcode وGradle. ولا تثبّت CocoaPods.

### 2.5 ‏iOS: ‏CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

إذا كان المشروع يستخدم Swift Package Manager بدل CocoaPods، يُفتح `ios/App/App.xcodeproj` في Xcode، ثم **File > Packages > Resolve Package Versions**، مع الانتظار حتى يكتمل الحل.

مع CocoaPods تُفتح مساحة العمل، لا ملف `.xcodeproj` أبدًا:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

يُختار محاكٍ أو جهاز متصل من شريط أدوات Xcode، ثم يُضغط **Run** ‏(⌘R).

### 2.6 ‏Android: مزامنة Gradle {#26-android--gradle-sync}

```bash
npx cap open android
```

يُفتح Android Studio. يلزم الانتظار حتى تكتمل **Gradle sync** (شريط التقدم في الأسفل). وإذا فشلت المزامنة، تُجرَّب **Build > Sync Project with Gradle Files** وتُراجع الأخطاء في لوحة **Build**.

يُختار محاكٍ أو جهاز متصل من قائمة الأجهزة، ثم يُضغط **Run** (المثلث الأخضر).

### 2.7 ربط سكربت الاختبار بالتطبيق {#27-plumbing-the-test-script-into-the-app}

أبسط طريقة هي إضافة زر في التطبيق المضيف يستدعي دالة `runStorageTests()` ويطبع النتائج في عنصر `<pre>` ظاهر أو في السجل الأصلي. المقتطفات في §3 دوال غير متزامنة مستقلة يمكن استدعاؤها من ذلك الزر. وتُستخدم `console.log` (تظهر في وحدة تحكم الجهاز في Xcode وفي `adb logcat`) لتسجيل النجاح والفشل أثناء المرور على المصفوفة.

---

## 3. مصفوفة الاختبار {#3-test-matrix}

تستخدم كل المقتطفات `defineStorage()` من `strata-storage`. وتُستورد في أعلى ملف الاختبار:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

كل قسم مستقل. ويمكن تشغيل الأقسام بأي ترتيب وكل منها وحده.

---

### 3.1 ‏Preferences ‏(UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**التخزين الأصلي:** ‏`NSUserDefaults` على iOS و`SharedPreferences` على Android. تبقى البيانات بعد إعادة تشغيل التطبيق لكنها غير مشفّرة. لا ينبغي تخزين الرموز أو بيانات الاعتماد هنا.

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**النتائج المتوقعة:**

| الخطوة | المتوقع |
|------|----------|
| `get` بعد `set` | تعيد `'hello-native'` (نصًا، لا null) |
| `keys` | تتضمن المصفوفة المفتاحين المكتوبين |
| `keys` بعد `remove` | `pref_key_a` غائب؛ والمفاتيح الأخرى موجودة |
| `keys` بعد `clear` | مصفوفة فارغة `[]` |

**فحص الدوام:** يُوقف التطبيق تمامًا (بالسحب على iOS، وبالإيقاف الإجباري على Android)، ثم يُعاد تشغيله وتُستدعى `storage.get('pref_test_key', { storage: 'preferences' })` قبل استدعاء `clear`. ويجب أن تعيد `'hello-native'` كما كانت.

---

### 3.2 ‏Secure ‏(Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**التخزين الأصلي:** ‏iOS Keychain ‏(`SecItemAdd`/`SecItemCopyMatching`)؛ وعلى Android ‏AES-256-GCM بمفاتيح تُولَّد في Android Keystore. ولا يوفر التطبيق أي مفتاح.

**ملاحظة Android:** يُصرَّف Strata Storage 5.x على API 37. وإذا فشلت مزامنة Gradle، تُفحص أدوات Capacitor 9 وcompile SDK في التطبيق المضيف قبل إعادة محاولة **File > Sync Project with Gradle Files** في Android Studio.

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**الدوام بعد إعادة تشغيل التطبيق:** هذه أهم خاصية في محوّل Secure. بعد استدعاء `set`، يُغلق التطبيق إجباريًا ويُعاد تشغيله. ثم:

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**النتائج المتوقعة:**

| الخطوة | المتوقع |
|------|----------|
| `get` بعد `set` | تعيد نص السر بالضبط |
| `keys` | تحوي `'secure_token'` |
| `get` بعد `remove` | تعيد `null` |
| `get` بعد إعادة تشغيل التطبيق | تعيد نص السر بالضبط (بقي Keychain / Android Keystore بعد إعادة التشغيل) |

#### 3.2b ‏Android: الترقية من 4.x {#32b-android-upgrading-from-4x}

كان الإصدار 4.x يحفظ القيم الآمنة في `EncryptedSharedPreferences` من Jetpack. ويحفظها 5.x في ملف خاص به، مشفّرة بمفاتيح من Android Keystore، وينقل كل قيمة قديمة عند أول قراءة لها.

1. تثبيت نسخة من التطبيق المضيف تستخدم `strata-storage@4.0.1` وكتابة `secure_token` بالمقتطف أعلاه.
2. تثبيت نسخة تستخدم 5.x فوقها. دون إلغاء التثبيت بينهما، لأن ذلك يحذف البيانات.
3. قراءة `secure_token`. يجب أن تعيد السر نفسه.
4. إيقاف التطبيق إجباريًا وفتحه من جديد والقراءة مرة أخرى. تأتي القيمة الآن من الملف الجديد.

#### 3.2c ‏Android: بعد استعادة نسخة احتياطية {#32c-android-after-a-restore}

قد تعيد النسخة الاحتياطية الملف المشفّر، لكنها لا تعيد مفتاحه أبدًا. تُقرأ قيمة آمنة على التثبيت المستعاد: يجب أن ترفض `get()` بخطأ `StorageReadError` ‏(`code: 'STORAGE_READ_FAILED'`). ولو أعادت `null` هنا لكان معناها «لا شيء مخزّن»، وهذا غير صحيح.

---

### 3.3 ‏SQLite {#33-sqlite}

هناك أربعة أمور للتحقق: (a) بقاء غلاف `StorageValue` كاملًا بعد كتابة ثم قراءة، و(b) إعادة null بعد انتهاء موعد TTL، و(c) عدم تشارك البيانات بين مثيلي محوّل بقيم `database`/`table` مختلفة، و(d) إعادة `size(true)` التفصيل `detailed`.

#### 3.3a كتابة قيمة ثم قراءتها مع الوسوم وTTL والبيانات الوصفية {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**ما الذي يُتحقق منه:** أن معالج `get` الأصلي يعيد كائن `StorageValue<T>` كاملًا، لا بايتات العمود الخام. ينفذ محوّل JS ‏`result.value as StorageValue<T>`؛ فإذا أعاد الجانب الأصلي القيمة الداخلية وحدها، تفشل كل فحوص الشكل أعلاه.

#### 3.3b انتهاء TTL {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c عزل المخازن المتعددة {#33c-multi-store-isolation}

هذا جوهر عقد تعدد المخازن: مثيلا `SqliteAdapter` بقيمتي `database` أو `table` مختلفتين يجب أن يقابلا جدولين منفصلين فعليًا، وألا تتسرب البيانات من أحدهما إلى الآخر أبدًا.

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**ما الذي يُتحقق منه:** أن المعالج الأصلي يستخدم `database` و`table` الممررتين إليه، فيكون `alpha.db` و`beta.db` ملفين مختلفين على القرص. ولو تجاهلهما لأعاد المخزنان كلاهما آخر قيمة كُتبت.

#### 3.3d شكل `size(true)` {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**شكل `info` المتوقع:**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

تختلف قيم البايت حسب الجهاز ومحتوى الصفوف؛ والمهم أن تكون حقول `detailed` الثلاثة موجودة وغير سالبة.

---

### 3.4 ‏Filesystem {#34-filesystem}

**التخزين الأصلي:** ملف JSON واحد لكل مفتاح، يُكتب في مجلد فرعي مخصص داخل منطقة التخزين المعزولة للتطبيق:

- iOS: ‏`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: ‏`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

يُحوَّل غلاف `StorageValue` الكامل إلى JSON ويُكتب محتوىً للملف. تسرد `keys()` المجلد. وتجمع `size()` أحجام الملفات.

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**التحقق من الملف الفعلي (اختياري لكنه موصى به):**

على محاكي iOS يمكن التأكد من وجود الملف فعلًا من نافذة الأجهزة والمحاكيات في Xcode: ‏**Window > Devices and Simulators**، ثم اختيار المحاكي، والنقر على أيقونة الإعدادات بجوار التطبيق، واختيار **Download Container**. ثم يُفك ضغط `.xcappdata` ويُبحث عن `AppData/Documents/strata_storage/fs_doc.json`.

على محاكي Android يُستخدم **Device File Explorer** في Android Studio (اللوحة في أسفل اليمين): الانتقال إلى `data/data/<your.app.id>/files/strata_storage/`. وبعد `set` ناجحة ينبغي أن يظهر `fs_doc.json` هناك.

---

### 3.5 ‏`isAvailable` لكل نوع تخزين {#35-isavailable-per-storage-type}

تُستدعى `isAvailable()` على كل محوّل قبل تشغيل مصفوفة الاختبار كاملة للتأكد من اتصال جسر الإضافة. وإذا أعاد أي منها `false` على غير المتوقع، فالحل في §5 استكشاف الأخطاء وإصلاحها.

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**مصفوفة المنصات المتوقعة:**

| نوع التخزين | محاكي iOS | جهاز iOS حقيقي | محاكي Android | جهاز Android حقيقي |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

تعيد `isAvailable()` القيمة `false` على منصة الويب (خارج Capacitor) بحكم التصميم؛ إذ تحرس `isCapacitor()` هذا الفحص. وتشغيل هذه الاختبارات في علامة تبويب بالمتصفح يعيد `false` دائمًا.

---

## 4. قائمة المتوقع مقابل الفعلي {#4-expected-vs-actual-checklist}

يُطبع هذا الجدول أو يُنسخ. وتُعلَّم كل خلية أثناء المرور على مصفوفة الاختبار في كل منصة. وتُعد الخلية ناجحة عندما تنجح كل استدعاءات `console.assert` ويطبع السجل `PASS <section>`.

| الاختبار | محاكي iOS | جهاز iOS حقيقي | محاكي Android | جهاز Android حقيقي |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: ‏preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: ‏filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: ‏clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: الدوام بعد إعادة التشغيل** | ☐ | ☐ | ☐ | ☐ |
| **Secure: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: ‏remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: الدوام بعد إعادة التشغيل** | ☐ | ☐ | ☐ | ☐ |
| **Secure: قيمة كتبها 4.x تُقرأ بعد الترقية** | — | — | ☐ | ☐ |
| **Secure: بعد استعادة نسخة احتياطية، ترمي `get` خطأ ولا تعيد null** | — | — | ☐ | ☐ |
| **SQLite: كتابة قيمة ثم قراءتها (شكل الغلاف)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: انتهاء TTL يعيد null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: عزل المخازن المتعددة** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: شكل size(true)** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: ‏clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: الملف ظاهر في مجلد Documents** | ☐ | ☐ | ☐ | ☐ |

---

## 5. استكشاف الأخطاء وإصلاحها {#5-troubleshooting}

### الإضافة غير مسجلة: كل استدعاء يعيد `undefined` {#plugin-not-registered--every-call-returns-undefined}

تتلقى طبقة JavaScript القيمة `undefined` من كل الاستدعاءات الأصلية عندما تغيب دالة عن الماكرو `CAP_PLUGIN` في `StrataStoragePlugin.m` أو عندما لا يُصرَّف الملف ضمن الهدف الأصلي. ينبغي فحص الآتي:

1. فتح `ios/Plugin/StrataStoragePlugin.m` والتأكد من أن الدالة المستدعاة تظهر في كتلة `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)`. والقائمة الكاملة ينبغي أن تكون:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   تمر عمليات filesystem عبر الدوال العامة `get/set/remove/clear/keys/size` مع `storage: 'filesystem'`؛ ولا تحتاج إلى مدخلات CAP_PLUGIN منفصلة.
2. تشغيل `npx cap sync ios` من جديد لفرض نسخ ملف `.m` المحدّث إلى مشروع Xcode، ثم تنظيف البناء (**Product > Clean Build Folder**، ⇧⌘K) وإعادة البناء.

### iOS: فشل `pod install` أو عدم العثور على الإضافة {#ios-pod-install-fails-or-plugin-not-found}

- التأكد من ظهور `strata-storage` في `ios/App/Podfile` (في المشاريع القائمة على CocoaPods) بعد `cap sync`. وإن لم يظهر، يُفحص وجود `node_modules/strata-storage/StrataStorage.podspec` وصلاحيته.
- تشغيل `pod repo update` ثم `pod install` من جديد إذا كانت ذاكرة المستودع المؤقتة قديمة.
- مع SPM: التأكد من أن مرجع الملف المحلي في قائمة حزم Xcode يشير إلى مجلد `strata-storage` الصحيح. وبعد إعادة تشغيل `yarn build` قد يلزم إعادة ضبط ذاكرة SPM المؤقتة من **File > Packages > Reset Package Caches**.

### Android: تعيد `isAvailable()` القيمة `false` لـ `secure` {#android-isavailable-returns-false-for-secure}

يتطلب Strata Storage 5.x ‏API 26 أو أحدث. ينبغي التأكد من minimum SDK المدمج في التطبيق المضيف واستخدام صورة محاكٍ بمستوى API 26+.

إذا كان التطبيق المضيف لا يزال يُصرَّف على ما دون API 37، تُحدَّث إعدادات Android فيه ويُزامَن من جديد:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: ‏`StorageReadError` لمفتاح "not on this device" {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

عادت بيانات التطبيق من نسخة احتياطية، ولا ينسخ Android احتياطيًا أبدًا المفتاح الذي شفّرها. ولا يمكن قراءة تلك القيم مرة أخرى. يُمسح المخزن الآمن ويُطلب من الشخص تسجيل الدخول من جديد:

```typescript
await storage.clear({ storage: 'secure' });
```

### تعدد مخازن SQLite: المخزنان يعيدان القيمة نفسها {#sqlite-multi-store-both-stores-return-the-same-value}

تتلقى المعالجات الأصلية `get`/`set`/`clear`/`keys` ‏`database` و`table` من كائن خيارات JS. وإذا ظل المخزنان يتصادمان، تُسجَّل خيارات استدعاء Capacitor الخام في المعالج الأصلي للتأكد من وصول المعاملين. على Android هذا هو `call.getString("database")` في معالج Java؛ وعلى iOS هو `call.getString("database")` في معالج Swift. وعودة `nil` تعني أن محوّل JS لا يمرر المعامل.

### ‏Filesystem: تعيد `isAvailable()` القيمة `false` {#filesystem-isavailable-returns-false}

تستدعي `FilesystemAdapter.isAvailable()` ‏`StrataStorage.isAvailable({ storage: 'filesystem' })` عبر الإضافة. ويجب أن يعالج المعالج الأصلي حالة `'filesystem'` صراحةً ويعيد `{ available: true }`. وإذا لم يكن فيه فرع لـ `filesystem`، فسينتهي إلى خطأ أو يعيد `false`. ينبغي التأكد من أن جدول التوجيه الأصلي يغطي أنواع التخزين الأربعة كلها.

### ‏Xcode: عدم العثور على فئة `StrataStoragePlugin` وقت التشغيل {#xcode-stratastorageplugin-class-not-found-at-runtime}

تُنظَّف البيانات المشتقة: في Xcode من **Product > Clean Build Folder** ‏(⇧⌘K)، ثم حذف `~/Library/Developer/Xcode/DerivedData`، ثم إعادة البناء. وإذا بقيت الفئة مفقودة، يُتأكد من إدراج `StrataStoragePlugin.swift` في مرحلة البناء **Compile Sources** للهدف.

