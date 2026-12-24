---
description: "ایک Strata Storage انسٹنس میں کئی اڈاپٹرز: متبادل اسٹوریج کا سلسلہ، ہر کال کا اڈاپٹر، پلیٹ فارم کے حساب سے چناؤ، اور ناکام لکھائی کہیں اور کیوں نہیں دہرائی جاتی۔"
---

# کئی اسٹوریجز کی مثالیں

Strata انسٹنس اپنے رجسٹر شدہ اڈاپٹرز میں سے چن سکتا ہے۔ ڈیفالٹ فہرست سے پہلا دستیاب اڈاپٹر شروع ہوتے وقت چنا جاتا ہے؛ بعد میں لکھائی کا ایرر آئے تو کوشش خود بخود کہیں اور نہیں ہوتی۔

## متبادل اسٹوریج کا سلسلہ {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

کال کرنے والے کی دستیابی کی اپنی ترجیح ہو تو اسی کام میں اڈاپٹرز کی فہرست دیں:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## خاص اسٹوریج کے کام {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

اڈاپٹر ویلیو کی عمر اور کوٹے کے حساب سے چنیں۔ `memory` صفحہ ختم ہونے پر مٹ جاتی ہے؛ `sessionStorage` ایک ٹیب تک رہتا ہے۔

## پلیٹ فارم کے مطابق اسٹوریج {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

نیٹو اسٹورز کے لیے اڈاپٹر رجسٹر کرنا اور ڈیوائس پر جانچ ضروری ہے۔ `secure` براؤزر کا متبادل نہیں ہے۔

## اسٹوریج کی مائیگریشن {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

پرانی کی ہٹانے سے پہلے مائیگریشن اصل ڈیٹا پر جانچیں۔ صرف null نہ آنے سے یہ ثابت نہیں ہوتا کہ آبجیکٹ برابر ہیں؛ یہ اہم ہو تو اپنی ایپ کے حساب سے جانچ شامل کریں۔

## اسٹوریج پر بوجھ بانٹنا {#storage-load-balancing}

Strata موجودہ استعمال دیکھ کر ویلیوز کو اڈاپٹرز کے درمیان منتقل نہیں کرتا۔ اپنی ایپ کے کوٹے اور ڈیٹا رکھنے کے اصولوں کے مطابق اڈاپٹر خود چنیں۔

## اسٹوریج کے سنک کا طریقہ {#storage-sync-strategy}

ٹیبز کے درمیان اطلاع کے لیے `sync` کنفیگر کریں اور تبدیلیاں سبسکرائب کریں۔ یہ ایک ہی وقت کی لکھائیوں کو ملا کر ایک نہیں کرتا۔ [ٹیبز کے درمیان سنک کی گائیڈ](../guides/features/sync.md) دیکھیں۔

## ڈیٹا کے حساب سے اسٹوریج چننا {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

براؤزر کی ویلیو ایسے نیٹو اڈاپٹر کو نہ بھیجیں جو رجسٹر نہ ہو، اور مقامی اسٹوریج کو لاگ اِن کی تصدیق میں سرور کی جگہ نہ دیں۔

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز](../api/adapters/README.md)
- [کنفیگریشن گائیڈ](../configuration.md)
