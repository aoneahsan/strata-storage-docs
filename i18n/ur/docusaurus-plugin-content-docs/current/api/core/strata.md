---
description: "Strata کلاس کا حوالہ: defineStorage()‎، ڈیفالٹ storage سنگلٹن اور new Strata()‎، پھر ہر میتھڈ کے پیرامیٹرز، لوٹائی جانے والی ویلیوز اور حدود۔"
---

# Strata کلاس API

Strata Storage کے ساتھ کام کرنے کی مرکزی کلاس۔

## انسٹنس بنانا {#creating-an-instance}

کام کا اسٹوریج انسٹنس تین طریقوں سے ملتا ہے۔ زیادہ تر ایپس کے لیے `defineStorage()` یا `strata-storage/default` میں بنا بنایا `storage` ٹھیک ہے؛ دونوں معیاری ویب اڈاپٹرز رجسٹر کرتے ہیں اور پہلے استعمال پر شروع ہوتے ہیں، اس لیے `initialize()` کو خود کال کرنے کی کبھی ضرورت نہیں پڑتی۔

### `defineStorage(config?)`: یہی تجویز کیا جاتا ہے {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

استعمال کے لیے تیار `Strata` انسٹنس لوٹاتا ہے، جس میں memory، `localStorage`، `sessionStorage`، IndexedDB،‏ cookies اور Cache API پہلے سے رجسٹر ہیں: Zustand جیسا آغاز، جو کسی فریم ورک سے بندھا نہیں۔ اسے کہیں بھی ایک بار بنائیں اور ہر جگہ امپورٹ کریں؛ Provider کی ضرورت نہیں۔ یہ پہلے استعمال پر شروع ہوتا ہے (ہر کام اندر ہی تیار ہونے کا انتظار کرتا ہے)، اس لیے `get`/`set`/`subscribe` فوراً کال کیے جا سکتے ہیں۔

### ڈیفالٹ `storage` سنگلٹن {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

یہ اسی فیکٹری سے بنتا ہے جس سے `defineStorage()`۔ اسے امپورٹ کرنے پر کوئی I/O نہیں ہوتا؛ آغاز پہلے استعمال پر ہوتا ہے۔ ایک ساتھ کئی کالز سے پہلے تیاری یقینی کرنی ہو تو ساتھ میں `ensureInitialized()` ایکسپورٹ ہوتا ہے (یہ اختیاری ہے، اور بار بار کال کرنے سے کچھ نہیں بدلتا)۔

### `new Strata(config?)`: خود بنانا {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

کون سے اڈاپٹرز رجسٹر ہوں، یہ پوری طرح خود طے کرنا ہو تو کنسٹرکٹر براہِ راست استعمال کریں۔ اپنے انسٹنس پر وہی ڈیفالٹ ویب سیٹ رجسٹر کرنے کے لیے `registerWebAdapters(strata)` ایکسپورٹ ہوتا ہے۔

#### پیرامیٹرز {#parameters}

- `config` (اختیاری): کنفیگریشن آبجیکٹ۔ [StrataConfig](./types.md#strataconfig) دیکھیں۔ `2.5.0` میں آنے والے ریکوری کے فیلڈز (`integrity`، `durableWrites`، `mirror`، `autoBackup`) [ریکوری اور سالمیت](../features/recovery.md) میں سمجھائے گئے ہیں۔

## میتھڈز {#methods}

### initialize()‎ {#initialize}

```typescript
async initialize(): Promise<void>
```

انسٹنس کو واضح طور پر شروع کرتا ہے۔ `defineStorage()` اور ایکسپورٹ کیا ہوا سنگلٹن پہلے استعمال پر شروع ہوتے ہیں؛ خود بنائے ہوئے انسٹنس میں استعمال سے پہلے اڈاپٹرز رجسٹر ہونے چاہییں۔

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get()‎ {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

اسٹوریج سے ویلیو لاتا ہے۔

#### پیرامیٹرز {#parameters-1}
- `key`: جو کی لانی ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns}
محفوظ ویلیو، یا نہ ملنے پر `null`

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

اسٹوریج میں ویلیو رکھتا ہے۔

#### پیرامیٹرز {#parameters-2}
- `key`: جس کی پر رکھنا ہے
- `value`: جو ویلیو رکھنی ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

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

نیٹو `secure` اسٹوریج کے لیے Capacitor اڈاپٹرز رجسٹر ہونے چاہییں۔ انکرپشن اور کمپریشن کے لیے انسٹنس میں ان کی کنفیگریشن چاہیے؛ [نیٹو سیٹ اپ](../../guides/platforms/capacitor.md)، [انکرپشن](../features/encryption.md) اور [کمپریشن](../features/compression.md) کی گائیڈز دیکھیں۔

### remove()‎ {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

اسٹوریج سے ویلیو ہٹاتا ہے۔

#### پیرامیٹرز {#parameters-3}
- `key`: جو کی ہٹانی ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

#### مثال {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has()‎ {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

دیکھتا ہے کہ کی اسٹوریج میں ہے یا نہیں۔

#### پیرامیٹرز {#parameters-4}
- `key`: جو کی دیکھنی ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-1}
کی ہو تو `true`، ورنہ `false`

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

اسٹوریج کا ڈیٹا صاف کرتا ہے۔

#### پیرامیٹرز {#parameters-5}
- `options` (اختیاری): صاف کرنے اور اسٹوریج کے آپشنز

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

تمام کیز لاتا ہے؛ چاہیں تو پیٹرن سے چھان کر۔

#### پیرامیٹرز {#parameters-6}
- `pattern` (اختیاری): کیز چھاننے کے لیے سٹرنگ یا RegExp پیٹرن
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-2}
ملنے والی کیز کی فہرست

#### مثال {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## سنکرونس API {#synchronous-api}

جس UI کوڈ کو `await` کے بغیر پڑھنا یا لکھنا ہو، اس کے لیے Strata بنیادی کاموں کی سنکرونس شکلیں دیتا ہے۔ `2.5.0` میں شامل ہوئیں۔

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

یہ صرف سنکرونس اڈاپٹرز پر چلتی ہیں: **`memory`، `localStorage`، `sessionStorage`، `cookies` اور `url`**۔ `storage` نہ دیا جائے تو `keysSync`/`clearSync` سنکرونس کام کر سکنے والے تمام اڈاپٹرز پر ایک ساتھ چلتے ہیں۔ اڈاپٹر رجسٹری سے بھی ڈھونڈا جاتا ہے، اس لیے اے سنکرونس `initialize()` مکمل ہونے سے پہلے بھی سنکرونس کالز چلتی ہیں۔

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### پابندیاں {#constraints}

- صرف اے سنکرونس اڈاپٹر (`indexedDB`، `cache`، `sqlite`، `filesystem`، `secure`، `preferences`) چننے پر `StorageError` آتا ہے؛ اس کی جگہ اے سنکرونس API استعمال کریں۔
- `{ encrypt: true }` یا `{ compress: true }` کے ساتھ `setSync` ایرر دیتا ہے: انکرپشن اور کمپریشن فطری طور پر اے سنکرونس ہیں۔ `await storage.set(...)` استعمال کریں۔
- انکرپٹ یا کمپریس کر کے رکھی ویلیو پر `getSync` ایرر دیتا ہے۔ اسے `await storage.get(...)` سے پڑھیں۔
- سنکرونس API میں TTL، ٹیگز اور میٹا ڈیٹا چلتے ہیں۔

### importRawSync()‎ {#importrawsync}

کسی اور کے لکھے ہوئے ایک `localStorage` / `sessionStorage` اندراج کو، جسے اس کی عین اصل کی سے بتایا گیا ہو، Strata کی ایک کی میں لے لیتا ہے اور اصل اندراج مٹا دیتا ہے۔ یہ اس ڈیٹا کو منتقل کرنے کا راستہ ہے جو اس لائبریری نے نہیں لکھا (براہِ راست `localStorage.setItem`، یا Strata سے پہلے کا zustand اسٹور)؛ پرانی کیز کی خودکار مائیگریشن ایسے ڈیٹا کو جان بوجھ کر نہیں لیتی۔ `3.1.0` میں شامل ہوا۔

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- اصل سٹرنگ جیسی ہے ویسی ہی رہتی ہے (پارس نہیں ہوتی)۔
- یہ لی ہوئی سٹرنگ لوٹاتا ہے، یا `null`، جب لینے کو کچھ نہ ہو یا `key` پر پہلے سے ویلیو ہو۔ `key` پر موجود ویلیو ہی رہتی ہے، اور کچھ منتقل نہیں ہوتا۔
- صرف `localStorage` اور `sessionStorage` سے امپورٹ ہو سکتا ہے۔ کوئی اور اڈاپٹر `StorageError` دیتا ہے۔
- اصل اندراج تبھی ہٹتا ہے جب نئی جگہ لکھنا کامیاب ہو جائے۔ `3.1.1` سے، جب `keyPrefix: false` کی وجہ سے دونوں کی اصل کی ایک ہی ہو، تو نیا لکھا ہوا ریپر برقرار رہتا ہے (ISSUE-14)۔

### size()‎ {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

اسٹوریج کے سائز کی معلومات لاتا ہے۔

#### پیرامیٹرز {#parameters-7}
- `detailed` (اختیاری): پوری تفصیل شامل کریں

#### کیا لوٹتا ہے {#returns-3}
سائز کی معلومات کا آبجیکٹ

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

ایڈوانسڈ شرطوں سے اسٹوریج میں کوئری کرتا ہے۔ شرطیں **صرف فیلڈ کے نام** سے **ڈی کوڈ کی ہوئی ویلیو** پر ملائی جاتی ہیں (مثلاً `{ age: { $gte: 18 } }`)؛ ریپر کے فیلڈز، جیسے `key`، `tags`، `created` اور `expires`، پر کوئری **نہیں** ہو سکتی۔ پورا طریقہ اور آپریٹرز (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`) [کوئری API](../features/query.md) میں ہیں۔

#### پیرامیٹرز {#parameters-8}
- `condition`: محفوظ ویلیو سے ملائی جانے والی شرطیں
- `options` (اختیاری): اسٹوریج کے آپشنز اور کوئری کے آپشنز (`sort`، `skip`، `limit`، `select`)

#### کیا لوٹتا ہے {#returns-4}
ملنے والے کی/ویلیو جوڑوں کی فہرست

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

اسٹوریج میں ہونے والی تبدیلیاں سبسکرائب کرتا ہے۔

#### پیرامیٹرز {#parameters-9}
- `callback`: اسٹوریج بدلنے پر چلنے والا فنکشن
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-5}
سبسکرپشن بند کرنے کا فنکشن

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

#### عملاً کون سی اسٹوریجز خبر دیتی ہیں {#which-backends-actually-deliver}

`options` نہ دینے پر یہ ان تمام رجسٹر شدہ اڈاپٹرز سے جڑتا ہے **جو تبدیلی کے ایونٹس بھیج سکتے ہیں**: `memory`، `localStorage`، `sessionStorage` اور `url`۔ `indexedDB`، `cookies` اور `cache` میں تبدیلی کی اپنی کوئی اطلاع نہیں ہوتی، اس لیے وہ چھوڑ دیے جاتے ہیں؛ یعنی بغیر دائرے والی سبسکرپشن رجسٹر شدہ اسٹوریجز سے کم کو سنتی ہے۔ یہی مطلوبہ نتیجہ ہے: جو بول سکتا ہے، ان سب کو سننا۔

جس اسٹوریج پر نظر نہیں رکھی جا سکتی، اس کا نام دینے پر انتباہ لاگ ہوتا ہے، کیونکہ کبھی نہ چلنے والی سبسکرپشن شاید ہی آپ کا ارادہ ہو:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note 2.9.0 سے پہلے
بغیر دائرے والی شکل `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter` کا **ایرر دیتی تھی**، کیونکہ جن اسٹوریجز کو سبسکرائب نہیں کیا جا سکتا وہ چھوڑی نہیں جاتی تھیں، اور `indexedDB` ہر ڈیفالٹ انسٹنس پر رجسٹر ہوتا ہے۔ ایرر اس کوڈ سے باہر نکل جاتا تھا جس نے سبسکرپشن بنائی تھی، اس لیے اکثر ایپ کا شروع ہونا ہی رک جاتا تھا۔ اس وقت کا حل دائرے کو `{ storage: 'localStorage' }` تک رکھنا تھا؛ وہ اب بھی چلتا ہے، اور ایک ہی اسٹوریج سے مطلب ہو تو زیادہ موزوں ہے۔
:::

### export()‎ {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

اسٹوریج کا ڈیٹا ایکسپورٹ کرتا ہے۔

#### پیرامیٹرز {#parameters-10}
- `options` (اختیاری): ایکسپورٹ کے آپشنز

#### کیا لوٹتا ہے {#returns-6}
سٹرنگ کی شکل میں ایکسپورٹ کیا ہوا ڈیٹا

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

اسٹوریج کا ڈیٹا امپورٹ کرتا ہے۔

#### پیرامیٹرز {#parameters-11}
- `data`: جو ڈیٹا امپورٹ کرنا ہے
- `options` (اختیاری): امپورٹ کے آپشنز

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

تمام محفوظ ڈیٹا کا ایسا بیک اپ بناتا ہے جسے کہیں بھی لے جایا جا سکے اور جس کی سالمیت جانچی جا سکے۔ `2.5.0` میں شامل ہوا۔ لوٹنے والی سٹرنگ میں ایک مینی فیسٹ ہوتا ہے (ورژن، ٹائم اسٹیمپ، FNV-1a چیک سم اور میٹا ڈیٹا سمیت پورا ایکسپورٹ)، تاکہ [`restore()`](#restore) خراب بیک اپ پکڑ سکے۔ مقررہ وقت پر اسنیپ شاٹ کے لیے ساتھ میں `config.autoBackup` رکھیں۔

#### کیا لوٹتا ہے {#returns-7}
JSON سٹرنگ، جس میں چیک سم والا مینی فیسٹ اور ڈیٹا ہوتا ہے۔

#### مثال {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore()‎ {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

[`snapshot()`](#snapshot) کی سٹرنگ سے ڈیٹا بحال کرتا ہے۔ `2.5.0` میں شامل ہوا۔ مینی فیسٹ کا چیک سم جانچتا ہے اور بیک اپ خراب ہو تو `IntegrityError` دیتا ہے۔ سادہ ایکسپورٹ (مینی فیسٹ کے بغیر) بھی چلتا ہے اور براہِ راست امپورٹ ہوتا ہے۔ اسنیپ شاٹ کا ڈیٹا ویلیو کے پورے ریپر کے ساتھ واپس لکھا جاتا ہے، اس لیے TTL، ٹیگز، انکرپشن کے فلیگز اور چیک سم برقرار رہتے ہیں۔

#### پیرامیٹرز {#parameters-12}
- `snapshot`: `snapshot()` کی بنائی ہوئی سٹرنگ (یا `export()` کی سیدھی سٹرنگ)
- `options` (اختیاری): امپورٹ کے آپشنز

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

ریکوری کے تمام ٹولز (سالمیت، پکی لکھائی، مرر، خودکار بیک اپ) [ریکوری اور سالمیت](../features/recovery.md) میں دیکھیں۔

### getTTL()‎ {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

کسی کی کی باقی میعاد لاتا ہے۔

#### پیرامیٹرز {#parameters-13}
- `key`: جو کی دیکھنی ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-8}
ختم ہونے تک کے ملی سیکنڈ، یا TTL نہ ہو تو `null`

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

کسی کی کا TTL بڑھاتا ہے۔

#### پیرامیٹرز {#parameters-14}
- `key`: جس کی کا وقت بڑھانا ہے
- `extension`: موجودہ TTL میں جوڑے جانے والے ملی سیکنڈ
- `options` (اختیاری): اسٹوریج کے آپشنز

#### مثال {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist()‎ {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

کی کو مستقل بناتا ہے (TTL ہٹاتا ہے)۔

#### پیرامیٹرز {#parameters-15}
- `key`: جس کی کو مستقل بنانا ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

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

وہ چیزیں لاتا ہے جن کی میعاد دیے گئے وقت کے اندر ختم ہوگی۔

#### پیرامیٹرز {#parameters-16}
- `timeWindow`: کتنے ملی سیکنڈ آگے تک دیکھنا ہے
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-9}
جلد ختم ہونے والی چیزوں کی فہرست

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

میعاد ختم ہو چکی چیزوں کی صفائی خود چلاتا ہے۔

#### پیرامیٹرز {#parameters-17}
- `options` (اختیاری): اسٹوریج کے آپشنز

#### کیا لوٹتا ہے {#returns-10}
کتنی چیزیں ہٹیں

#### مثال {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword()‎ {#generatepassword}

```typescript
generatePassword(length?: number): string
```

محفوظ، بے ترتیب پاس ورڈ بناتا ہے۔

#### پیرامیٹرز {#parameters-18}
- `length` (اختیاری): پاس ورڈ کی لمبائی (ڈیفالٹ: 32)

#### کیا لوٹتا ہے {#returns-11}
بنا ہوا پاس ورڈ

#### مثال {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash()‎ {#hash}

```typescript
async hash(data: string): Promise<string>
```

SHA-256 سے ڈیٹا کا ہیش بناتا ہے۔

#### پیرامیٹرز {#parameters-19}
- `data`: جس ڈیٹا کا ہیش بنانا ہے

#### کیا لوٹتا ہے {#returns-12}
ہیکس میں لکھا ہیش

#### مثال {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes()‎ {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

دستیاب اسٹوریج کی اقسام کی فہرست لاتا ہے۔

#### کیا لوٹتا ہے {#returns-13}
دستیاب اسٹوریج کی اقسام کے ناموں کی فہرست

#### مثال {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities()‎ {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

اسٹوریج اڈاپٹرز کی صلاحیتیں لاتا ہے۔

#### پیرامیٹرز {#parameters-20}
- `storage` (اختیاری): اسٹوریج کی کوئی خاص قسم

#### کیا لوٹتا ہے {#returns-14}
صلاحیتوں کا آبجیکٹ، یا تمام صلاحیتوں کا میپ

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

اسٹوریج کے تمام کنکشن بند کرتا ہے اور وسائل چھوڑ دیتا ہے۔

#### مثال {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## فیکٹری فنکشنز {#factory-functions}

یہ ماڈیول کی سطح کے ایکسپورٹ ہیں (کلاس کے سٹیٹک میتھڈ نہیں)۔

### defineStorage()‎ {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

ایسا `Strata` انسٹنس بناتا ہے جس میں معیاری ویب اڈاپٹرز پہلے سے رجسٹر ہوں۔ آغاز کے لیے یہی تجویز کیا جاتا ہے؛ [انسٹنس بنانا](#creating-an-instance) دیکھیں۔

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters()‎ {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

memory، `localStorage`، `sessionStorage`، IndexedDB،‏ cookies اور Cache API کے اڈاپٹرز موجودہ انسٹنس پر رجسٹر کرتا ہے اور وہی انسٹنس لوٹاتا ہے، تاکہ آگے کی کالز جوڑی جا سکیں۔ `defineStorage()` اندر سے اسی کو استعمال کرتا ہے؛ خود کنفیگر کیے ہوئے `new Strata(...)` میں ڈیفالٹ ویب سیٹ شامل کرنا ہو تو اسے براہِ راست کال کریں۔

### ensureInitialized()‎ {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

`strata-storage/default` سے ایکسپورٹ ہوتا ہے۔ ڈیفالٹ `storage` سنگلٹن کو شروع کرواتا ہے اور تیار ہونے تک رکتا ہے۔ یہ اختیاری ہے (ہر کام خود تیاری کا انتظار کرتا ہے)، اور بار بار کال کرنے سے کچھ نہیں بدلتا۔

## ایونٹس {#events}

Strata کلاس سبسکرپشن کے ذریعے ایونٹس بھیجتی ہے:

- `set` - ویلیو سیٹ ہونے پر
- `remove` - ویلیو ہٹنے پر  
- `clear` - اسٹوریج صاف ہونے پر
- `expire` - کسی چیز کی میعاد ختم ہونے پر

## ایررز سنبھالنا {#error-handling}

تمام اے سنکرونس میتھڈز ایرر دے سکتے ہیں۔ تفصیل [ایرر کلاسز](./errors.md) میں دیکھیں۔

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

## آگے کیا {#next-steps}

- [اسٹوریج کے آپشنز](./types.md#storageoptions) جانیں
- [اسٹوریج اڈاپٹرز](../adapters/README.md) دیکھیں
- [ایررز سنبھالنے](./errors.md) کے بارے میں پڑھیں
