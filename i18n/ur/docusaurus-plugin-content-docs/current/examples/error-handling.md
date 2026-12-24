---
title: "اسٹوریج کے ایررز سنبھالیں"
topics: [examples, errors]
description: "Strata Storage کی ناکامیاں سنبھالیں: ناکام لکھائی پکڑیں، مستقل اڈاپٹرز ترتیب سے آزمائیں، اور عوامی ایرر کلاسز سے انکرپشن کے ایررز کے بعد بات سنبھالیں۔"
---

# اسٹوریج کے ایررز سنبھالیں

کی موجود نہ ہو تو `get()`، `null` لوٹاتا ہے۔ اسٹوریج کا کام پھر بھی ریجیکٹ ہو سکتا ہے: اڈاپٹر دستیاب نہ ہو، ویلیو درست نہ ہو، کوٹہ ختم ہو یا انکرپٹڈ ویلیو پڑھی نہ جا سکے۔ ایرر وہاں پکڑیں جہاں آپ کی UI دوبارہ کوشش یا ریکوری کا راستہ دکھا سکے۔

- [ناکام لکھائی سنبھالیں](#write)
- [مستقل اڈاپٹرز ترتیب سے آزمائیں](#fallback)
- [انکرپشن کی ناکامیاں](#encryption)

<a id="write"></a>
## ⚠️ ناکام لکھائی سنبھالیں {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

پڑھنے پر `null` آنا لکھائی کا ایرر نہیں، اور ناکام لکھائی کو محفوظ ہو چکی نہیں دکھانا چاہیے۔ ڈرافٹ کو صرف میموری میں تبھی رکھیں جب ری لوڈ پر اس کا کھو جانا قابلِ قبول ہو۔

<a id="fallback"></a>
## 🗂️ مستقل اڈاپٹرز ترتیب سے آزمائیں {#fallback}

`storage` کے آپشن میں دستیابی کے حساب سے اڈاپٹرز کی فہرست دی جا سکتی ہے، مگر چناؤ کے بعد لکھائی ناکام ہو تو یہ وعدہ نہیں کہ اگلی اسٹوریج آزمائی جائے گی۔ لکھائی کی ناکامی سنبھالنے کے لیے ہر اڈاپٹر خود آزمائیں:

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

بعد میں اسی جگہ سے پڑھنا ضروری ہو تو لوٹائے گئے اڈاپٹر کا نام رکھ لیں۔ براؤزر دونوں راستے بند کر سکتا ہے۔

<a id="encryption"></a>
## 🔐 انکرپشن کی ناکامیاں {#encryption}

انکرپٹڈ ویلیو پڑھنے کے لیے صارف کا وہی پاس ورڈ چاہیے جو لکھتے وقت دیا گیا تھا۔ `encrypt: true` استعمال کرنے سے پہلے انسٹنس پر انکرپشن کنفیگر کریں؛ [انکرپشن گائیڈ](../guides/features/encryption.md) دیکھیں۔ `EncryptionError` کی مدد سے آپ ویلیو کو غائب سمجھنے کے بجائے پاس ورڈ دوبارہ مانگ سکتے ہیں۔

نہ `StrataConfig.onError` نام کا کوئی کال بیک ہے، نہ غائب کی پر `NotFoundError` آتا ہے۔ ایرر کی رپورٹ اپنے catch بلاک میں جوڑیں، اور ویلیو یا پاس ورڈ لاگ نہ کریں۔
