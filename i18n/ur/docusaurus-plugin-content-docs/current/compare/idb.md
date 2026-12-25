---
title: "idb سے Strata Storage پر منتقلی"
sidebar_label: "idb سے"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb کے promise والے IndexedDB کی جگہ Strata Storage کی کی/ویلیو کالز کب لائیں: اسٹور اور کی ایک سٹرنگ میں، object store کی کاپی، اور کیا چھوٹ جاتا ہے۔"
---

# idb سے منتقلی

idb،‏ IndexedDB ہی ہے، promises کے ساتھ: object stores، انڈیکس، cursors اور ٹرانزیکشنز آپ کے ہاتھ میں رہتے ہیں۔ Strata یہ سب چھپا دیتا ہے، اس لیے آپ انہیں سوچ سمجھ کر استعمال کرتے ہیں تو یہ قدم غلط ہے۔ یہ تب موزوں ہے جب آپ بس `get` اور `put` کال کرتے ہوں، اور IndexedDB کی زبان میں سوچنا نہ چاہتے ہوں یا ویلیو کہیں اور بھی چاہیے ہو۔

## اسٹور اور کی ایک ہی سٹرنگ بن جاتے ہیں {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`، انڈیکس کے بغیر سب کچھ دیکھتا ہے |
| `db.transaction(...)` | کوئی بدل نہیں: ہر کال اپنی جگہ الگ ہے |
| `openDB` میں `upgrade()` | ضرورت نہیں: ایسا کوئی اسکیما نہیں جس کا ورژن رکھنا ہو |

دو لکھائیوں کو ایک ساتھ کامیاب یا ایک ساتھ ناکام ہونا ہو تو اس ڈیٹا کے لیے idb رکھیں۔ کی پر سابقہ اس لیے ہے کہ Strata میں ہر اڈاپٹر کی کیز ایک ہی جگہ ہوتی ہیں، نام والے object stores نہیں ہوتے؛ انہیں الگ رکھنے کا دوسرا طریقہ [`namespace`](../configuration.md) ہے۔

## ایک object store کاپی کریں {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

ورژن دیے بغیر `openDB` کال کریں تو ڈیٹابیس جیسا ہے ویسا ہی کھلتا ہے اور کوئی اپ گریڈ نہیں چلتا۔ Strata کے اپنے ڈیٹابیس کا نام الگ ہے، اس لیے آپ کا ڈیٹابیس تب تک نہیں چھیڑا جاتا جب تک آپ idb کا `deleteDB` کال نہ کریں؛ یہ بعد کی کسی ریلیز میں کریں، جب اصل کیز درست واپس پڑھی جا چکی ہوں۔

## idb کی ڈاکس میں کیا ہے {#what-idb-documents}

ہم نے idb کی README اور npm کا اندراج 24 دسمبر 2026 کو پڑھا۔ ان میں IndexedDB کا بیان ہے، رن ٹائم ڈیپنڈنسیز کے بغیر، اور بس۔ دوسرے ویب اسٹورز، URL، نیٹو اسٹورز اور ویب اور نیٹو کے مشترکہ API کا ذکر نہیں آتا، اس لیے وہ سطریں اس جدول میں نہیں ہیں۔ [idb کو خود دیکھیں](https://github.com/jakearchibald/idb)، یا [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/idb) پر موازنہ کریں۔

| اسٹور یا صلاحیت | idb | Strata Storage |
|---|---|---|
| IndexedDB | ہاں ([ذریعہ](https://github.com/jakearchibald/idb/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں ([ذریعہ](https://registry.npmjs.org/idb/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | idb | Strata Storage |
|---|---|---|
| لائسنس | ISC ([ذریعہ](https://registry.npmjs.org/idb/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 8.0.4 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 1,488 بائٹس، minify کے بعد 3,599، ورژن 8.0.4، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 40,982,312، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/idb)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
