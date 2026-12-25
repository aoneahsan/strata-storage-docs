---
title: "store2 سے Strata Storage پر منتقلی"
sidebar_label: "store2 سے"
description: "store2 کے store.get اور store.set کی جگہ Strata Storage کی سنکرونس کالز لائیں، namespaces ملائیں، اور Strata کی اپنی کیز چھیڑے بغیر localStorage کی ویلیوز کاپی کریں۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# store2 سے منتقلی

store2 سنکرونس ہے، اور Strata کی `localStorage` اور `sessionStorage` کالز بھی، اس لیے زیادہ تر کام بس نام بدلنے کا ہے۔ جو سائٹ صرف یہی دو جگہیں استعمال کرتی ہے، اس کے لیے store2 چھوٹا پیکیج ہے اور منتقلی سے کچھ نہیں ملتا۔ فائدہ تبھی ہے جب ویلیوز کو IndexedDB،‏ cookie،‏ URL یا نیٹو اسٹور بھی چاہیے ہو۔

## نئے نام، ایک ایک کال {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

سنکرونس کالز انکرپٹ یا کمپریس نہیں کر سکتیں۔ ان کے لیے اے سنکرونس `set()` اور `get()` چاہییں۔

## موجودہ ڈیٹا کاپی کریں {#copy-whats-there}

store2 آپ کی کی پر سادہ JSON سٹرنگ رکھتا ہے۔ Strata `strata:` سابقے کے ساتھ اپنے ریپر میں لکھتا ہے، اس لیے کاپی کے دوران دونوں ایک ہی `localStorage` میں رہ سکتے ہیں۔ `store.getAll()` کو اس جگہ کی ہر کی نظر آتی ہے، Strata کی بھی، اس لیے انہیں چھوڑ دیں۔

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

آپ کی پرانی کیز تب تک وہیں رہتی ہیں جب تک آپ انہیں نہ ہٹائیں، اور ان میں سے کچھ کسی اور کوڈ کی ہو سکتی ہیں، اس لیے جو مٹانی ہیں ان کے نام لکھیں۔ Strata کیا چھوئے گا اور کیا نہیں، یہ [کیز کس کی ہیں](../configuration.md#key-ownership) میں سمجھایا گیا ہے۔

آپ ایک سادہ ویلیو کو منتقل کر کے اصل کو اسی قدم میں ہٹانا چاہیں تو `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` یہی کرتا ہے، مگر یہ سٹرنگ کو جوں کا توں رکھتا ہے، اس لیے جو واپس ملے اس پر `JSON.parse` چلانا ہوگا۔

## store2 اپنے بارے میں کیا کہتا ہے {#store2s-own-description}

store2 کی README اور npm کے اندراج سے، 24 دسمبر 2026 کو پڑھا گیا: localStorage،‏ sessionStorage، اور کوئی رن ٹائم ڈیپنڈنسی نہیں۔ main برانچ کی README اب 3.0.0 کے ریلیز کینڈیڈیٹس کے لیے cookie والی جگہ اور اے سنکرونس IndexedDB والی جگہ کا ذکر بھی کرتی ہے؛ 2.14.4 میں، جو `npm install store2` سے ملتا ہے، یہ نہیں ہیں۔ URL، نیٹو اسٹورز یا ویب اور نیٹو کے ایک ہی API کا ذکر نہیں، اس لیے وہ سطریں یہاں نہیں دکھائی گئیں۔ ذکر نہ ہونا اور چیز کا نہ ہونا ایک بات نہیں۔ [store2 کو خود دیکھیں](https://github.com/nbubna/store)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/store2) کھولیں۔

| اسٹور یا صلاحیت | store2 | Strata Storage |
|---|---|---|
| localStorage | ہاں ([ذریعہ](https://github.com/nbubna/store/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| IndexedDB | جزوی۔ main برانچ کی README ایک اے سنکرونس IndexedDB جگہ، `store2/indexeddb`، کا ذکر کرتی ہے، npm کے `next` ٹیگ پر موجود 3.0.0 کے ریلیز کینڈیڈیٹس کے ساتھ؛ `latest` ریلیز 2.14.4 میں یہ درج نہیں ([ذریعہ](https://github.com/nbubna/store/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| sessionStorage | ہاں ([ذریعہ](https://github.com/nbubna/store/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| Cookies | جزوی۔ main برانچ کی README cookie کی دو جگہوں، `store2/cookie` اور `store2/cookies`، کا ذکر کرتی ہے، npm کے `next` ٹیگ پر موجود 3.0.0 کے ریلیز کینڈیڈیٹس کے ساتھ؛ `latest` ریلیز 2.14.4 میں یہ درج نہیں ([ذریعہ](https://github.com/nbubna/store/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں ([ذریعہ](https://registry.npmjs.org/store2/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | store2 | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/store2/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 2.14.4 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 1,984 بائٹس، minify کے بعد 5,096، ورژن 2.14.4، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 2,905,942، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/store2)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
