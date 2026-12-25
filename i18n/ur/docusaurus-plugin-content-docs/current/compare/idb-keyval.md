---
title: "idb-keyval سے Strata Storage پر منتقلی"
sidebar_label: "idb-keyval سے"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb-keyval سے Strata Storage پر آئیں: وہی get،‏ set اور del، موجودہ اندراج ساتھ لانا، اور میعاد اور انکرپشن کے بدلے سائز میں کیا بڑھتا ہے۔"
---

# idb-keyval سے منتقلی

idb-keyval کا سائز Strata Storage کے مقابلے میں بہت ہی کم ہے (اعداد نیچے ہیں)۔ آپ کو بس IndexedDB میں کی/ویلیو چاہیے تو اسی پر رہیں۔ منتقلی کی وجہ میعاد، انکرپشن یا ٹیبز کے درمیان سنک ہے، جو ورنہ آپ کو اس کے اردگرد خود لکھنا پڑے، یا ایسی ویلیوز جنہیں نیٹو اسٹور تک بھی پہنچنا ہو۔

## وہی فعل، ایک آپشن زیادہ {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` رکھیں تو ہر کال پر `storage` کا آپشن دہرانا نہیں پڑتا۔ `setMany`، `getMany` اور `update` کا براہِ راست بدل نہیں ہے: `set()` اور `get()` کو لوپ میں چلائیں۔

## موجودہ اندراج ساتھ لائیں {#carry-existing-entries-over}

idb-keyval ہر وہ کی لیتا ہے جو IndexedDB میں درست ہو: سٹرنگز کے علاوہ نمبر، تاریخیں اور فہرستیں بھی۔ Strata کی کیز سٹرنگ ہوتی ہیں، اس لیے طے کریں کہ باقی کیا بنیں گی۔ یہ کوڈ سٹرنگز کو ویسے ہی رکھتا ہے اور نمبروں کو سٹرنگ بنا دیتا ہے۔

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## بدلے میں کیا آتا ہے {#what-you-take-on}

آپ 830 بائٹس کی جگہ ایک بڑا پیکیج لے رہے ہیں؛ دونوں کی پیمائش نیچے جدول میں ہے۔ [TTL](../guides/features/ttl.md) اور [انکرپشن](../guides/features/encryption.md) جیسی خصوصیات آپ کے مانگنے تک بند رہتی ہیں، اس لیے سادہ `set()` پہلے جیسا ہی چلتا ہے۔

پرانا ڈیٹابیس بعد کی کسی ریلیز میں idb-keyval کے `clear()` سے مٹائیں، جب آپ اصل کیز واپس پڑھ کر دیکھ چکے ہوں۔

## idb-keyval، اس کی README کے الفاظ میں {#idb-keyval-as-its-readme-puts-it}

24 دسمبر 2026 کو دیکھا گیا۔ idb-keyval کی README میں IndexedDB کا ذکر ہے اور npm کے اندراج میں کوئی ڈیپنڈنسی درج نہیں۔ وہاں localStorage،‏ sessionStorage،‏ cookies،‏ URL، کسی نیٹو اسٹور، یا ویب اور نیٹو کے ایک ہی API کا ذکر نہیں، اس لیے وہ آٹھ سطریں شامل نہیں کی گئیں۔ تصدیق کے لیے [idb-keyval کو خود دیکھیں](https://github.com/jakearchibald/idb-keyval)؛ دونوں لائبریریوں کی پوری تفصیل [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/idb-keyval) پر ہے۔

| اسٹور یا صلاحیت | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | ہاں ([ذریعہ](https://github.com/jakearchibald/idb-keyval/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں ([ذریعہ](https://registry.npmjs.org/idb-keyval/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | idb-keyval | Strata Storage |
|---|---|---|
| لائسنس | Apache-2.0 ([ذریعہ](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 6.3.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 830 بائٹس، minify کے بعد 2,085، ورژن 6.3.0، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 18,711,336، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
