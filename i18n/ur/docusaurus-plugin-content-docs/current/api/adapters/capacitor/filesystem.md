---
description: "Strata Storage کا filesystem اڈاپٹر Capacitor کے ذریعے iOS اور Android پر ویلیوز کو نیٹو فائلوں میں رکھتا ہے: سیٹ اپ، صلاحیتیں اور میتھڈز کا حوالہ۔"
---

# Filesystem اڈاپٹر

Capacitor کے ذریعے iOS اور Android کے نیٹو فائل سسٹم میں اسٹوریج۔

> **v2.6.0:** `FilesystemAdapter` میں اب iOS اور Android کا اصلی نیٹو کوڈ ہے۔ `isAvailable()` دونوں پلیٹ فارمز پر `true` لوٹاتا ہے۔ اس سے پہلے کے ورژنز میں نیٹو کوڈ نہیں تھا، اس لیے یہ اڈاپٹر ڈیوائس پر عملاً دستیاب نہیں تھا۔
>
> **ڈیوائس پر جانچ باقی ہے:** نیٹو کوڈ مکمل ہے اور اس کا کوڈ ریویو ہو چکا ہے۔ سمولیٹر اور اصلی ڈیوائس پر تصدیق کا حساب [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md) میں ہے۔

## جائزہ {#overview}

ہر کی، ایپ کی سینڈ باکس اسٹوریج کے ایک الگ سب فولڈر میں، ایک JSON فائل کی شکل میں رہتی ہے:

- **iOS:** ‏`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** ‏`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

فائل میں JSON بنا ہوا پورا `StorageValue` ریپر ہوتا ہے، اس لیے لکھنے اور واپس پڑھنے پر TTL، ٹیگز اور میٹا ڈیٹا برقرار رہتے ہیں۔ لکھتے وقت ایک تیاری کا مرحلہ آتا ہے تاکہ تبدیلی ایک ہی بار میں ہو: ویلیو پہلے مخصوص سب فولڈر `strata_storage/.strata-staging/` کی عارضی فائل میں لکھی جاتی ہے، پھر نام بدل کر اپنی جگہ پہنچتی ہے۔ مقصد یہ ہے کہ محفوظ ویلیو کی جگہ ادھوری لکھائی نہ آ جائے؛ کریش والے راستے کی اوپر بتائی گئی ڈیوائس جانچ ابھی باقی ہے۔

ویب پر (Capacitor کے بغیر) `isAvailable()`، `false` لوٹاتا ہے اور تمام کالز میموری والے متبادل پر جاتی ہیں۔

### صلاحیتیں {#capabilities}

| خصوصیت | سپورٹ |
|---------|---------|
| پائیداری | ✅ ہاں (ایپ کا سینڈ باکس فائل سسٹم) |
| سنکرونس | ❌ نہیں (اے سنکرونس I/O) |
| تبدیلی پر نظر | ✅ ہاں |
| تلاش | ✅ محدود (کی کے سابقے سے) |
| فہرست بنانا (`keys()`) | ✅ ہاں |
| گنجائش | ڈیوائس پر ایپ کے لیے دستیاب اسٹوریج جتنی |
| کارکردگی | فائل I/O کی رفتار (بدلتی رہتی ہے؛ بہت سی چھوٹی کیز پر SQLite سے سست) |
| TTL سپورٹ | ✅ ہاں (ویلیو کے ریپر میں رہتا ہے) |
| بیچ سپورٹ | ✅ ہاں |
| ٹرانزیکشن سپورٹ | ❌ نہیں |
| `size(true)` | ✅ ہاں (v2.6.0+) |

## استعمال {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## API حوالہ {#api-reference}

تمام میتھڈز `BaseAdapter` کے معیاری اصولوں پر چلتے ہیں۔ اس اڈاپٹر کی اپنی خاص باتیں نیچے ہیں۔

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

iOS یا Android پر Capacitor ایپ کے اندر چلنے پر `true` لوٹاتا ہے۔ براؤزر میں `false` لوٹاتا ہے۔

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

`strata_storage/<sanitised-key>.json` پڑھ کر محفوظ `StorageValue<T>` ریپر دوبارہ بناتا ہے۔ فائل نہ ہو تو `null` لوٹاتا ہے۔ فائل میں درست JSON نہ ہو تب بھی `null` لوٹاتا ہے (جیسے ویلیو تھی ہی نہیں)؛ خراب پرانی فائلوں پر ایرر نہیں آتا۔

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

`value` کو JSON بنا کر نام بدلنے کے ذریعے ایک ہی بار میں لکھتا ہے:

1. `strata_storage/.strata-staging/<sanitised-key>.tmp` میں لکھنا
2. نام بدل کر `strata_storage/<sanitised-key>.json` کرنا

اس طرح پروسیس بیچ میں رک جائے تو بھی ادھوری فائل نظر نہیں آتی۔

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

`strata_storage/<sanitised-key>.json` کو مٹاتا ہے۔ فائل نہ ہو تو کچھ نہیں کرتا۔

### `clear(): Promise<void>` {#clear-promisevoid}

`strata_storage/` کی ہر `.json` فائل مٹاتا ہے۔ تیاری والے سب فولڈر کی فائلیں بھی ہٹ جاتی ہیں۔ خود فولڈر نہیں مٹتا۔

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

`strata_storage/` کی فہرست بناتا ہے، ہر `.json` فائل کا نام اصل شکل میں واپس لاتا ہے اور اصل کیز لوٹاتا ہے۔ `.strata-staging/` کی عارضی فائلیں اس فہرست میں کبھی نہیں آتیں؛ جس کی کا نام عارضی فائل جیسا ہو (مثلاً `"backup.tmp"`) وہ بھی محفوظ رہتی ہے اور `keys()` اسے لوٹاتا ہے۔

`pattern` دیا جائے تو لوٹنے والی فہرست سابقے یا glob سے چھانی جاتی ہے۔

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

`strata_storage/` کی تمام `.json` فائلوں کے بائٹس جمع کرتا ہے۔

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` تمام کیز کے بائٹس کا مجموعہ ہے، `detailed.values` JSON بنی ویلیوز کے بائٹس کا مجموعہ ہے، اور `detailed.metadata` میں ٹائم اسٹیمپ، ٹیگز اور میٹا ڈیٹا کے فیلڈز آتے ہیں۔

## کنفیگریشن {#configuration}

`FilesystemAdapter` کا کنسٹرکٹر ابھی کوئی آپشن نہیں لیتا۔ اسٹوریج کے سب فولڈر کا نام (`strata_storage`) اور تیاری کا فولڈر (`strata_storage/.strata-staging`) طے شدہ ہیں۔

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## پلیٹ فارم سے متعلق باتیں {#platform-notes}

### iOS {#ios}

فائلیں ایپ کی `NSDocumentsDirectory` میں رہتی ہیں، یعنی ڈیفالٹ طور پر iCloud بیک اپ میں شامل ہوتی ہیں۔ بڑا ڈیٹا یا ایسا ڈیٹا رکھنا ہو جو دوبارہ بنایا جا سکے (کیش، اخذ کیا ہوا ڈیٹا)، تو فولڈر پر `NSURLIsExcludedFromBackupKey` ریسورس ویلیو سیٹ کر کے اسے بیک اپ سے باہر رکھیں؛ اڈاپٹر یہ خود نہیں کرتا۔

### Android {#android}

فائلیں `Context.getFilesDir()` میں رہتی ہیں، جو ایپ کی اندرونی نجی اسٹوریج ہے۔ فائل سسٹم کی کوئی اجازت نہیں چاہیے (نہ `READ_EXTERNAL_STORAGE`، نہ `WRITE_EXTERNAL_STORAGE`)۔

Filesystem اڈاپٹر ویلیوز کو سادہ JSON میں رکھتا ہے اور اپنی طرف سے انکرپٹ نہیں کرتا۔ حساس ڈیٹا کے لیے [Secure اڈاپٹر](./secure.md) استعمال کریں، جو ہر اندراج کو Android Keystore میں رکھی کلید سے انکرپٹ کرتا ہے۔

## کہاں کام آتا ہے {#use-cases}

### بڑی دستاویزات محفوظ کرنا {#persisting-large-documents}

Filesystem اڈاپٹر سب سے زیادہ وہاں کام آتا ہے جہاں ویلیو Preferences (چھوٹی ویلیوز کے لیے) کے حساب سے بہت بڑی ہو، یا خود ایک فائل جیسی ہو، مثلاً کیش کیے ہوئے API جواب، لوگوں کے لکھے ڈرافٹ یا ایکسپورٹ کی ہوئی رپورٹس۔

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### آف لائن دستاویزات کا اسٹور {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## حدود {#limitations}

- **سب فولڈرز کی تہیں نہیں**: تمام فائلیں ایک ہی `strata_storage/` فولڈر میں رہتی ہیں۔ کی کے نام میں آنے والے سلیش انڈر اسکور بن جاتے ہیں؛ ہر کی کے لیے فولڈر کے اندر فولڈر نہیں بنتے۔
- **ٹرانزیکشنز نہیں**: SQLite کے برعکس، ایک ہی کی پر بیک وقت ہونے والی لکھائیاں آپس میں ٹکرا سکتی ہیں۔ اڈاپٹر کو ایک وقت میں ایک ہی جگہ سے استعمال کریں یا اپنا لاک لگائیں۔
- **بہت سی چھوٹی کیز پر SQLite سے سست**: ہر کی کے لیے الگ فائل I/O چاہیے۔ چھوٹی ویلیوز بار بار پڑھنی لکھنی ہوں تو [SQLite اڈاپٹر](./sqlite.md) بہتر ہے۔
- **براؤزر میں دستیاب نہیں**: Capacitor رن ٹائم کے باہر `isAvailable()`، `false` لوٹاتا ہے۔

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز کا جائزہ](../README.md)
- [SQLite اڈاپٹر](./sqlite.md): بہت سے چھوٹے کی/ویلیو جوڑوں کے لیے بہتر
- [پلیٹ فارم گائیڈ: iOS](../../../guides/platforms/ios.md)
- [پلیٹ فارم گائیڈ: Android](../../../guides/platforms/android.md)
- [ڈیوائس پر جانچ کی گائیڈ](../../../guides/platforms/device-verification.md)
