---
description: "جس ڈیٹا کا خاموشی سے کھو جانا منظور نہیں، اس کے لیے Strata Storage کی اختیاری ریکوری: سالمیت کے چیک سم، پکی لکھائی، پڑھتے وقت مرمت والا مرر اور اسنیپ شاٹ بیک اپ۔"
---

# ریکوری اور سالمیت

## جائزہ {#overview}

Strata Storage میں ایسے ڈیٹا کے لیے ریکوری کی کئی اختیاری خصوصیات ہیں جس کا خاموشی سے کھو جانا منظور نہیں: سالمیت کے چیک سم، پکی لکھائی، پڑھتے وقت مرمت والا مرر، اور سالمیت جانچے ہوئے اسنیپ شاٹس۔ `2.5.0` میں شامل ہوئیں۔ **یہاں کی ہر خصوصیت ڈیفالٹ طور پر بند ہے**؛ ہر ایک کا کچھ بوجھ ہے، اس لیے وہی آن کریں جس کی آپ کے ڈیٹا کو ضرورت ہو۔

## خصوصیات {#features}

- **سالمیت کے چیک سم**: پڑھتے وقت تیز FNV-1a چیک سم سے انجانے میں ہونے والی خرابی پکڑتے ہیں۔
- **پکی لکھائی**: ہر لکھائی کو واپس پڑھتی ہے اور تصدیق ہونے تک دوبارہ کوشش کرتی ہے۔
- **مرر**: لکھائی کی نقل بیک اپ اڈاپٹرز میں رکھتا ہے، اور خرابی ملنے یا اصل جگہ پر ویلیو نہ ہونے پر وہیں سے واپس لاتا ہے (پڑھتے وقت مرمت)۔
- **اسنیپ شاٹس اور خودکار بیک اپ**: کہیں بھی لے جائے جا سکنے والے، چیک سم سے جانچے ہوئے بیک اپ بناتے ہیں اور انہیں مقررہ وقت پر چلاتے ہیں۔

## سالمیت کے چیک سم {#integrity-checksums}

انسٹنس پر `integrity: true` سے، یا ہر کال پر `{ verify: true }` سے آن کریں۔ Strata ہر محفوظ ویلیو کا FNV-1a چیک سم نکالتا ہے اور ہر بار پڑھتے وقت جانچتا ہے۔

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

پڑھتے وقت جانچ ناکام ہو تو Strata اس ترتیب میں چلتا ہے:

1. `mirror` کنفیگر ہو تو مرر سے مرمت کی کوشش کرتا ہے (نیچے دیکھیں)۔
2. ورنہ، `{ ignoreCorruption: true }` دیا گیا ہو تو `null` لوٹاتا ہے۔
3. ورنہ، `IntegrityError` دیتا ہے۔

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **صاف بات:** یہ چیک سم **FNV-1a ہیں، جو کرپٹوگرافک نہیں**۔ یہ کم خرچ میں *انجانے میں ہونے والی* خرابی پکڑتے ہیں: ادھوری لکھائی، پلٹے ہوئے بٹس، نامکمل اسٹوریج۔ جان بوجھ کر کی گئی چھیڑ چھاڑ کو یہ **نہیں** روکتے: جو حملہ آور ویلیو بدل سکتا ہے، وہ چیک سم بھی دوبارہ نکال سکتا ہے۔ چھیڑ چھاڑ سے بچاؤ کے لیے [انکرپشن](../../guides/features/encryption.md) استعمال کریں۔

### الگ سے چلنے والے چیک سم فنکشنز {#standalone-checksum-helpers}

چیک سم کے فنکشنز براہِ راست استعمال کے لیے ایکسپورٹ ہوتے ہیں:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

چیک سم نہ دیا جائے تو `verifyChecksum`، `true` لوٹاتا ہے، اس لیے اسے کسی شرط کے بغیر کال کرنا محفوظ ہے۔

## پکی لکھائی {#durable-writes}

انسٹنس پر `durableWrites: true` سے، یا ہر کال پر `{ durable: true }` سے آن کریں۔ لکھنے کے بعد Strata ویلیو واپس پڑھ کر چیک سم ملاتا ہے اور فرق ہونے پر دوبارہ کوشش کرتا ہے۔ چند کوششوں کے بعد بھی لکھائی کی تصدیق نہ ہو تو `StorageError` دیتا ہے۔

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

اس سے ہر لکھائی پر ایک ریڈ بڑھ جاتا ہے۔ اسے ان لکھائیوں کے لیے رکھیں جو کھونی نہیں چاہییں، بار بار چلنے والے کاموں کے لیے نہیں۔

## مرر (پڑھتے وقت مرمت) {#mirroring-read-repair}

`mirror: [storageType, ...]` ہر لکھائی اور ہٹانے کو فہرست میں دی گئی بیک اپ اسٹوریجز پر بھی کرتا ہے۔ اصل جگہ پر ویلیو نہ ملے یا سالمیت کی جانچ میں خرابی نکلے تو Strata اس پہلے مرر سے ویلیو لاتا ہے جو اب بھی درست نکلے، اور اصل جگہ کی وہیں مرمت کر دیتا ہے۔

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

مرر کے اڈاپٹرز انسٹنس پر رجسٹر ہونے چاہییں (ڈیفالٹ ویب اڈاپٹرز میں `localStorage` اور `indexedDB` آتے ہیں)۔ مرر کی ناکامی لاگ ہوتی ہے، مگر اصل کام کبھی نہیں رکتا۔

## اسنیپ شاٹس اور خودکار بیک اپ {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` تمام ڈیٹا (میٹا ڈیٹا سمیت) کہیں بھی لے جائی جا سکنے والی سٹرنگ میں ایکسپورٹ کرتا ہے، جس میں چیک سم کا مینی فیسٹ ہوتا ہے۔ `restore()` وہ چیک سم جانچتا ہے اور بیک اپ خراب ہو تو `IntegrityError` دیتا ہے۔ `restore()` سیدھی `export()` سٹرنگ (مینی فیسٹ کے بغیر) بھی لیتا ہے۔

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

اسنیپ شاٹ کا ڈیٹا ویلیو کے پورے ریپر کے ساتھ واپس آتا ہے، اس لیے TTL، ٹیگز، انکرپشن کے فلیگز اور چیک سم برقرار رہتے ہیں (`import()` کے برعکس، جو ویلیوز کو `set()` سے دوبارہ ریپر میں رکھتا ہے)۔

### مقررہ وقت پر خودکار بیک اپ {#scheduled-auto-backup}

`autoBackup` کسی پائیدار اڈاپٹر میں مقررہ وقت پر اسنیپ شاٹ لیتا رہتا ہے:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

`storage.close()` کال کرنے پر ٹائمر خود بخود بند ہو جاتا ہے۔

## کنفیگریشن کا حوالہ {#configuration-reference}

| کنفیگریشن کا فیلڈ | ہر کال کا آپشن | ڈیفالٹ | اثر |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | بند | ہر ویلیو کا FNV-1a چیک سم نکالنا اور جانچنا۔ |
| `durableWrites: boolean` | `durable: boolean` | بند | ہر لکھائی واپس پڑھ کر جانچنا، فرق ہو تو دوبارہ کوشش کرنا۔ |
| `mirror: StorageType[]` | — | کوئی نہیں | لکھائی اور ہٹانے کی نقل بیک اپ میں رکھنا؛ خرابی یا ویلیو نہ ملنے پر پڑھتے وقت مرمت کرنا۔ |
| `autoBackup: { interval, storage, key? }` | — | کوئی نہیں | کسی پائیدار اڈاپٹر میں مقررہ وقت پر `snapshot()`۔ |
| — | `ignoreCorruption: boolean` | بند | سالمیت کی جانچ ناکام ہونے پر (مرر سے مرمت کے بعد)، ایرر دینے کے بجائے `null` لوٹانا۔ |

## خرچ اور سمجھوتے {#cost--trade-offs}

- سالمیت ہر ویلیو پر پڑھتے اور لکھتے وقت ایک چھوٹا ہیش بڑھاتی ہے۔
- پکی لکھائی ہر لکھائی پر ایک ریڈ بڑھاتی ہے۔
- مرر لکھائی کا خرچ مررز کی تعداد جتنا گنا کر دیتا ہے۔
- خودکار بیک اپ ہر بار تمام ڈیٹا سیریلائز کرتا ہے؛ وقفہ اور پائیدار اڈاپٹر اپنے ڈیٹا کے سائز کے حساب سے چنیں۔

انہیں پورے انسٹنس پر نہیں، ضرورت والے ڈیٹا پر ہی آن کریں، سوائے اس کے کہ پورے اسٹور کی ریکوری نہایت اہم ہو۔

## یہ بھی دیکھیں {#see-also}

- [Strata کلاس API](../core/strata.md): `snapshot()`، `restore()`، ریکوری کی کنفیگریشن
- [ایرر کلاسز](../core/errors.md): `IntegrityError`، `StorageError`
- [انکرپشن](../../guides/features/encryption.md): چھیڑ چھاڑ سے بچاؤ کے لیے (چیک سم کرپٹوگرافک نہیں ہیں)
