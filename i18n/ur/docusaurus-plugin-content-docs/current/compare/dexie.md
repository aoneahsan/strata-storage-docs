---
title: "Dexie.js سے Strata Storage پر منتقلی"
sidebar_label: "Dexie.js سے"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Dexie.js کا ڈیٹابیس کب Strata Storage کا کی/ویلیو ڈیٹا بن سکتا ہے: ٹیبل کی کالز کیز میں، ایک ٹیبل کی کاپی اور واپس پڑھنا، اور کب Dexie پر ہی رہیں۔"
---

# Dexie.js سے منتقلی

Dexie.js ایک ڈیٹابیس ہے: ورژن والے اسکیما، انڈیکس، اکٹھی لکھائیاں، لائیو کوئریز۔ Strata Storage کی/ویلیو کی ایک پرت ہے۔ آپ کی کوئریز انڈیکس پر ٹکی ہیں یا ٹیبلز میں ہزاروں سطریں ہیں تو Dexie پر رہیں: `storage.query()` انڈیکس استعمال نہیں کرتا، اسٹور کی ہر کی پڑھ کر ڈی کوڈ کرتا ہے۔ یہ گائیڈ چھوٹے معاملے کے لیے ہے، جہاں Dexie میں سیٹنگز، ڈرافٹ اور کیش ہی رہ گئے ہوں اور آپ کو نیٹو اسٹورز بھی چاہییں۔

## ٹیبل کی کالز سے کیز تک {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | کوئی بدل نہیں: یہاں اسکیما ہوتا ہی نہیں |

کوئری آپ کی محفوظ ویلیو کے فیلڈز سے ملان کرتی ہے، اس کی کی یا ٹیگز سے نہیں، اس لیے ایک قسم کے ریکارڈ چننے کے لیے ہر ویلیو میں `type` کا فیلڈ رکھیں ([کوئری گائیڈ](../guides/features/queries.md))۔

## ایک ٹیبل کاپی کریں {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## واپس پڑھنا {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

نتائج کسی انڈیکس سے ترتیب میں نہیں آتے، اس لیے ترتیب خود لگائیں۔ Dexie کا کوڈ مٹانے سے پہلے اپنے ڈیٹا کی اصل جیسی مقدار پر کوئری کا وقت ناپیں۔

## Dexie.js، اس کے اپنے صفحات سے {#dexiejs-from-its-own-pages}

24 دسمبر 2026 تک Dexie کی README اور npm کا اندراج IndexedDB کی، اور رن ٹائم ڈیپنڈنسی نہ ہونے کی تصدیق کرتے ہیں۔ ان میں localStorage،‏ sessionStorage،‏ cookies،‏ URL،‏ Keychain،‏ Android کی محفوظ اسٹوریج، نیٹو preferences یا ویب اور نیٹو اسٹورز کے ایک ہی API کا ذکر نہیں، اس لیے وہ سطریں نہیں دکھائی گئیں۔ کسی صفحے کا خاموش رہنا یہ نہیں بتاتا کہ لائبریری میں وہ چیز نہیں ہے: [Dexie.js کو خود دیکھیں](https://dexie.org)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/dexie) کھولیں۔

| اسٹور یا صلاحیت | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | ہاں ([ذریعہ](https://github.com/dexie/Dexie.js/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں ([ذریعہ](https://registry.npmjs.org/dexie/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | Dexie.js | Strata Storage |
|---|---|---|
| لائسنس | Apache-2.0 ([ذریعہ](https://registry.npmjs.org/dexie/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 4.4.7 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 32,804 بائٹس، minify کے بعد 100,611، ورژن 4.4.7، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 3,783,372، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
