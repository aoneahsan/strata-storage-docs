---
description: "مرجع فئة Strata: ‏defineStorage()‎ ومثيل storage الافتراضي وnew Strata()‎، ثم كل دالة مع معاملاتها وقيمها المعادة وقيودها."
---

# واجهة فئة Strata

الفئة الرئيسية للتعامل مع Strata Storage.

## إنشاء مثيل {#creating-an-instance}

هناك ثلاث طرق للحصول على مثيل تخزين جاهز للعمل. يناسب معظم التطبيقات استخدام `defineStorage()` أو `storage` الجاهز في `strata-storage/default`؛ فكلاهما يسجل محوّلات الويب القياسية ويتهيأ عند أول استخدام، فلا حاجة أبدًا إلى استدعاء `initialize()` يدويًا.

### `defineStorage(config?)`: موصى بها {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

تعيد مثيل `Strata` جاهزًا للاستخدام، مع تسجيل مسبق لمحوّلات memory و`localStorage` و`sessionStorage` وIndexedDB وcookies وCache API: نقطة دخول على نمط Zustand لا ترتبط بإطار عمل. يُنشأ مرة واحدة في أي مكان ويُستورد من كل مكان؛ ولا حاجة إلى Provider. وهو يتهيأ عند أول استخدام (كل عملية تنتظر الجاهزية داخليًا)، فيمكن استدعاء `get`/`set`/`subscribe` فورًا.

### مثيل `storage` الافتراضي {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

يُبنى من المصنع نفسه الذي تستخدمه `defineStorage()`. لا يُجري استيراده أي إدخال/إخراج؛ فالتهيئة تحدث عند أول استخدام. وتُصدَّر إلى جانبه `ensureInitialized()` لفرض الجاهزية قبل سلسلة من الاستدعاءات (وهي اختيارية، وتكرارها لا يغير شيئًا).

### `new Strata(config?)`: يدويًا {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

يُستخدم المُنشئ مباشرة عند الرغبة في تحكم كامل في المحوّلات المسجلة. وتُصدَّر `registerWebAdapters(strata)` لتسجيل مجموعة الويب الافتراضية نفسها على مثيل مخصص.

#### المعاملات {#parameters}

- `config` (اختياري): كائن الإعدادات. التفاصيل في [StrataConfig](./types.md#strataconfig). حقول الاسترداد الجديدة في `2.5.0` ‏(`integrity` و`durableWrites` و`mirror` و`autoBackup`) موثّقة في [الاسترداد والسلامة](../features/recovery.md).

## الدوال {#methods}

### initialize()‎ {#initialize}

```typescript
async initialize(): Promise<void>
```

تهيئ المثيل صراحةً. تتهيأ `defineStorage()` والمثيل المصدَّر عند أول استخدام؛ أما المثيلات اليدوية فتحتاج إلى محوّلات مسجلة قبل الاستخدام.

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get()‎ {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

تجلب قيمة من التخزين.

#### المعاملات {#parameters-1}
- `key`: المفتاح المطلوب جلبه
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns}
القيمة المخزّنة أو `null` إذا لم توجد

#### مثال {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set()‎ {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

تخزّن قيمة.

#### المعاملات {#parameters-2}
- `key`: المفتاح الذي تُخزَّن القيمة تحته
- `value`: القيمة المطلوب تخزينها
- `options` (اختياري): خيارات التخزين

#### مثال {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

يحتاج تخزين `secure` الأصلي إلى تسجيل محوّلات Capacitor. ويحتاج التشفير والضغط إلى مثيل مضبوط لهما؛ التفاصيل في أدلة [الإعداد الأصلي](../../guides/platforms/capacitor.md) و[التشفير](../features/encryption.md) و[الضغط](../features/compression.md).

### remove()‎ {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

تزيل قيمة من التخزين.

#### المعاملات {#parameters-3}
- `key`: المفتاح المطلوب إزالته
- `options` (اختياري): خيارات التخزين

#### مثال {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has()‎ {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

تتحقق من وجود مفتاح في التخزين.

#### المعاملات {#parameters-4}
- `key`: المفتاح المطلوب التحقق منه
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-1}
`true` إذا كان المفتاح موجودًا، و`false` إذا لم يكن

#### مثال {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear()‎ {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

تمسح بيانات التخزين.

#### المعاملات {#parameters-5}
- `options` (اختياري): خيارات المسح والتخزين

#### مثال {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys()‎ {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

تجلب كل المفاتيح، مع إمكانية التصفية بنمط.

#### المعاملات {#parameters-6}
- `pattern` (اختياري): نص أو نمط RegExp لتصفية المفاتيح
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-2}
مصفوفة المفاتيح المطابقة

#### مثال {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## الواجهة المتزامنة {#synchronous-api}

لشيفرة الواجهة التي يجب أن تقرأ أو تكتب دون `await`، يوفر Strata نسخًا متزامنة من العمليات الأساسية. أُضيفت في `2.5.0`.

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

تعمل هذه على المحوّلات المتزامنة فقط: **`memory` و`localStorage` و`sessionStorage` و`cookies` و`url`**. وبلا `storage` صريح، تجمع `keysSync`/`clearSync` بين المحوّلات القادرة على التزامن. ويرجع البحث إلى سجل المحوّلات، فتعمل الاستدعاءات المتزامنة حتى قبل اكتمال `initialize()` غير المتزامنة.

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### القيود {#constraints}

- استهداف محوّل غير متزامن فقط (`indexedDB` أو `cache` أو `sqlite` أو `filesystem` أو `secure` أو `preferences`) يرمي `StorageError`؛ وتُستخدم الواجهة غير المتزامنة بدلًا من ذلك.
- ترمي `setSync` مع `{ encrypt: true }` أو `{ compress: true }` خطأ: فالتشفير والضغط غير متزامنين بطبيعتهما. تُستخدم `await storage.set(...)`.
- ترمي `getSync` خطأ على قيمة مخزّنة مشفّرة أو مضغوطة. تُقرأ عبر `await storage.get(...)`.
- تدعم الواجهة المتزامنة TTL والوسوم والبيانات الوصفية.

### importRawSync()‎ {#importrawsync}

تتبنى إدخالًا خارجيًا واحدًا من `localStorage` / `sessionStorage`، محددًا بمفتاحه الفعلي الدقيق، في مفتاح Strata، وتحذف الأصل. وهي مسار الترحيل للبيانات التي كتبها شيء غير هذه المكتبة (استدعاء `localStorage.setItem` خام، أو مخزن zustand سابق لـ Strata)، والتي يتعمد الترحيل الضمني للمفاتيح القديمة ألا يتبناها. أُضيفت في `3.1.0`.

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- يُحفظ النص الخام كما هو (دون تحليل).
- تعيد النص المتبنى، أو `null` عندما لا يوجد ما يُتبنى أو عندما يحمل `key` قيمة بالفعل. تفوز القيمة الموجودة في `key`، ولا يُنقل شيء.
- لا يمكن الاستيراد إلا من `localStorage` و`sessionStorage`. وأي محوّل آخر يرمي `StorageError`.
- لا يُزال المصدر إلا بعد نجاح الكتابة في الوجهة. ومنذ `3.1.1`، عندما تجعل `keyPrefix: false` المصدر والوجهة المفتاح الفعلي نفسه، يبقى الغلاف المكتوب حديثًا (ISSUE-14).

### size()‎ {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

تجلب معلومات حجم التخزين.

#### المعاملات {#parameters-7}
- `detailed` (اختياري): تضمين تفصيل كامل

#### القيمة المعادة {#returns-3}
كائن معلومات الحجم

#### مثال {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query()‎ {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

تستعلم في التخزين بشروط متقدمة. تطابق الشروط **القيمة بعد فك ترميزها** باستخدام **أسماء الحقول المجردة** (مثل `{ age: { $gte: 18 } }`)؛ أما حقول الغلاف مثل `key` و`tags` و`created` و`expires` فـ**لا** يمكن الاستعلام عنها. النموذج الكامل والمعاملات (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`) في [واجهة الاستعلام](../features/query.md).

#### المعاملات {#parameters-8}
- `condition`: شروط الاستعلام المطابقة على القيمة المخزّنة
- `options` (اختياري): خيارات التخزين مع خيارات الاستعلام (`sort` و`skip` و`limit` و`select`)

#### القيمة المعادة {#returns-4}
مصفوفة أزواج المفتاح والقيمة المطابقة

#### مثال {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe()‎ {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

تشترك في تغييرات التخزين.

#### المعاملات {#parameters-9}
- `callback`: دالة تُستدعى عند تغيّر التخزين
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-5}
دالة لإلغاء الاشتراك

#### مثال {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### أي أماكن التخزين ترسل فعلًا {#which-backends-actually-deliver}

يؤدي حذف `options` إلى الارتباط بكل محوّل مسجل **يستطيع إرسال أحداث التغيير**: ‏`memory` و`localStorage` و`sessionStorage` و`url`. أما `indexedDB` و`cookies` و`cache` فليس لها إشعار تغيير أصلي وتُتخطى، فيسمع الاشتراك غير المحدد أماكن تخزين أقل من المسجلة. وهذه هي النتيجة المقصودة: مراقب يسمع كل ما يستطيع الكلام.

تحديد مكان تخزين لا يمكن مراقبته بالاسم يسجل تحذيرًا، لأن اشتراكًا لا يمكن أن يعمل أبدًا ليس هو المقصود في الغالب:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note قبل 2.9.0
كانت الصيغة غير المحددة **ترمي** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`، لأن التوزيع لم يكن يتخطى الأماكن التي لا تستطيع الاشتراك، و`indexedDB` مسجل على كل مثيل افتراضي. ولأن الخطأ كان ينتشر خارج الشيفرة التي أعدت الاشتراك، فكثيرًا ما كان يوقف إقلاع التطبيق معه. وكان الحل البديل هو التحديد بـ `{ storage: 'localStorage' }`؛ ولا يزال يعمل، وهو أدق عندما يهم مكان تخزين واحد فقط.
:::

### export()‎ {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

تصدّر بيانات التخزين.

#### المعاملات {#parameters-10}
- `options` (اختياري): خيارات التصدير

#### القيمة المعادة {#returns-6}
البيانات المصدّرة كنص

#### مثال {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import()‎ {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

تستورد بيانات التخزين.

#### المعاملات {#parameters-11}
- `data`: البيانات المطلوب استيرادها
- `options` (اختياري): خيارات الاستيراد

#### مثال {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot()‎ {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

تنشئ نسخة احتياطية محمولة يمكن التحقق من سلامتها لكل البيانات المخزّنة. أُضيفت في `2.5.0`. يتضمن النص المعاد بيانًا (الإصدار والطابع الزمني ومجموع FNV-1a الاختباري والتصدير الكامل مع البيانات الوصفية) لتتمكن [`restore()`](#restore) من كشف نسخة تالفة. وللنسخ المجدولة تُقرن بـ `config.autoBackup`.

#### القيمة المعادة {#returns-7}
نص JSON يحوي بيان المجموع الاختباري والمحتوى.

#### مثال {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore()‎ {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

تستعيد البيانات من نص [`snapshot()`](#snapshot). أُضيفت في `2.5.0`. تتحقق من المجموع الاختباري في البيان وترمي `IntegrityError` إذا كانت النسخة تالفة. ويُقبل أيضًا نص تصدير عادي (بلا بيان) ويُستورد مباشرة. وتُكتب محتويات اللقطة مع أغلفة القيم كاملة، فتُحفظ TTL والوسوم وأعلام التشفير والمجاميع الاختبارية.

#### المعاملات {#parameters-12}
- `snapshot`: نص أنتجته `snapshot()` (أو نص `export()` خام)
- `options` (اختياري): خيارات الاستيراد

#### مثال {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

أدوات الاسترداد كلها (السلامة والكتابة المتينة والنسخ المرآتي والنسخ الاحتياطي التلقائي) في [الاسترداد والسلامة](../features/recovery.md).

### getTTL()‎ {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

تجلب المدة المتبقية من صلاحية المفتاح.

#### المعاملات {#parameters-13}
- `key`: المفتاح المطلوب التحقق منه
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-8}
المللي ثانية المتبقية حتى الانتهاء، أو `null` إذا لم توجد TTL

#### مثال {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL()‎ {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

تمدد TTL لمفتاح.

#### المعاملات {#parameters-14}
- `key`: المفتاح المطلوب تمديده
- `extension`: المللي ثانية المضافة إلى TTL الحالية
- `options` (اختياري): خيارات التخزين

#### مثال {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist()‎ {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

تجعل المفتاح دائمًا (تزيل TTL).

#### المعاملات {#parameters-15}
- `key`: المفتاح المطلوب إبقاؤه دائمًا
- `options` (اختياري): خيارات التخزين

#### مثال {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring()‎ {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

تجلب العناصر التي تنتهي صلاحيتها خلال نافذة زمنية.

#### المعاملات {#parameters-16}
- `timeWindow`: المللي ثانية المقبلة المطلوب فحصها
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-9}
مصفوفة العناصر القريبة من الانتهاء

#### مثال {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired()‎ {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

تشغّل تنظيف العناصر المنتهية يدويًا.

#### المعاملات {#parameters-17}
- `options` (اختياري): خيارات التخزين

#### القيمة المعادة {#returns-10}
عدد العناصر المزالة

#### مثال {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword()‎ {#generatepassword}

```typescript
generatePassword(length?: number): string
```

تولّد كلمة مرور عشوائية آمنة.

#### المعاملات {#parameters-18}
- `length` (اختياري): طول كلمة المرور (الافتراضي: 32)

#### القيمة المعادة {#returns-11}
كلمة المرور المولّدة

#### مثال {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash()‎ {#hash}

```typescript
async hash(data: string): Promise<string>
```

تحسب تجزئة البيانات بخوارزمية SHA-256.

#### المعاملات {#parameters-19}
- `data`: البيانات المطلوب حساب تجزئتها

#### القيمة المعادة {#returns-12}
التجزئة بالترميز الست عشري

#### مثال {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes()‎ {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

تجلب قائمة أنواع التخزين المتاحة.

#### القيمة المعادة {#returns-13}
مصفوفة أسماء أنواع التخزين المتاحة

#### مثال {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities()‎ {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

تجلب قدرات محوّلات التخزين.

#### المعاملات {#parameters-20}
- `storage` (اختياري): نوع تخزين محدد

#### القيمة المعادة {#returns-14}
كائن القدرات، أو خريطة بكل القدرات

#### مثال {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close()‎ {#close}

```typescript
async close(): Promise<void>
```

تغلق كل اتصالات التخزين وتحرر الموارد.

#### مثال {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## دوال المصنع {#factory-functions}

هذه صادرات على مستوى الوحدة (لا دوال ساكنة في الفئة).

### defineStorage()‎ {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

تنشئ مثيل `Strata` مع تسجيل محوّلات الويب القياسية مسبقًا. وهي نقطة الدخول الموصى بها؛ التفاصيل في [إنشاء مثيل](#creating-an-instance).

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters()‎ {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

تسجل محوّلات memory و`localStorage` و`sessionStorage` وIndexedDB وcookies وCache API على مثيل قائم وتعيده ليتاح تسلسل الاستدعاءات. تستخدمها `defineStorage()` داخليًا؛ وتُستدعى مباشرة لإضافة مجموعة الويب الافتراضية إلى `new Strata(...)` مضبوط يدويًا.

### ensureInitialized()‎ {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

تُصدَّر من `strata-storage/default`. تفرض تهيئة مثيل `storage` الافتراضي وتنتظر الجاهزية. وهي اختيارية (كل عملية تنتظر الجاهزية تلقائيًا) وتكرارها لا يغير شيئًا.

## الأحداث {#events}

ترسل فئة Strata الأحداث عبر نظام الاشتراك:

- `set` - عند تعيين قيمة
- `remove` - عند إزالة قيمة  
- `clear` - عند مسح التخزين
- `expire` - عند انتهاء صلاحية عنصر

## معالجة الأخطاء {#error-handling}

يمكن لكل الدوال غير المتزامنة أن ترمي أخطاء. التفاصيل في [فئات الأخطاء](./errors.md).

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## الخطوات التالية {#next-steps}

- التعرف على [خيارات التخزين](./types.md#storageoptions)
- استكشاف [محوّلات التخزين](../adapters/README.md)
- القراءة عن [معالجة الأخطاء](./errors.md)
