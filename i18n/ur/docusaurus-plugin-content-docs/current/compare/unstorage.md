---
title: "unstorage سے Strata Storage پر منتقلی"
sidebar_label: "unstorage سے"
description: "کلائنٹ کوڈ میں unstorage کے getItem اور setItem کی جگہ Strata Storage کی کالز لائیں، ڈرائیورز کو اڈاپٹرز سے ملائیں، اور جانیں کہ سرور ڈرائیورز کی وجہ سے کب وہیں رہیں۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# unstorage سے منتقلی

وہی کوڈ سرورز یا edge رن ٹائمز پر بھی چلتا ہے، یا آپ Redis،‏ S3 یا Cloudflare KV جوڑتے ہیں، تو unstorage پر رہیں۔ Strata میں سرور کے ڈرائیور نہیں ہیں، اور نہ یہ اس کا مقصد ہے۔ Strata اس اسٹوریج کے لیے ہے جو پوری کی پوری ڈیوائس پر رہتی ہے، جہاں آپ کو Keychain،‏ Android Keystore کی انکرپشن، SQLite،‏ cookies یا URL چاہیے۔

## زیادہ تر نام وہی ہیں {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | جن کالز کو ضرورت ہو ان پر `{ storage: 'preferences' }` |

کسی پاتھ پر ڈرائیور جوڑنے کے بجائے آپ کال پر اڈاپٹر کا نام دیتے ہیں، یا `defaultStorages` سے ترتیب ایک بار طے کر دیتے ہیں۔

## ایک ڈرائیور سے دوسرے میں کاپی {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

دونوں لائبریریاں ایک ہی `localStorage` میں ہوں تو سابقے کی جانچ Strata کے اپنے اندراج کاپی ہونے سے روکتی ہے۔ unstorage الگ کرنے والے نشان کو `:` میں بدل دیتا ہے، اس لیے `a/b` لکھی ہوئی کی `a:b` بن کر آتی ہے۔ جو کوڈ یہ کیز خود جوڑ کر بناتا ہے، اسے بدل لیں۔

پرانے ڈرائیور پر `base` رکھا تھا تو وہی سیٹ کریں، ورنہ فہرست میں آپ کی جگہ سے باہر کی کیز بھی آ جائیں گی۔ ہٹانے سے پہلے اصل کیز واپس پڑھ کر دیکھیں۔

## unstorage کے ڈرائیورز، اس کی ڈاکس کے مطابق {#unstorages-drivers-as-documented}

ہم نے ڈرائیورز کی فہرست، گائیڈ اور npm کا اندراج 24 دسمبر 2026 کو پڑھا۔ چار سطروں کا ذکر ان صفحات پر نہیں ہے اور وہاں یہی لکھا ہے؛ یہ تحریر کی کمی ہے، لائبریری پر فیصلہ نہیں۔ [unstorage کو خود دیکھیں](https://unstorage.unjs.io)، یا دونوں کو [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/unstorage) پر دیکھیں۔

| اسٹور یا صلاحیت | unstorage | Strata Storage |
|---|---|---|
| localStorage | ہاں ([ذریعہ](https://unstorage.unjs.io/drivers)، 24 دسمبر 2026) | ہاں |
| IndexedDB | ہاں۔ idb-keyval کے ذریعے ([ذریعہ](https://unstorage.unjs.io/drivers)، 24 دسمبر 2026) | ہاں |
| sessionStorage | ہاں ([ذریعہ](https://unstorage.unjs.io/drivers)، 24 دسمبر 2026) | ہاں |
| Cookies | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| URL پیرامیٹرز بطور اسٹور | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| iOS Keychain | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| Android کی محفوظ اسٹوریج (Keystore پر مبنی) | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| نیٹو preferences (UserDefaults / SharedPreferences) | ہاں۔ ‎@capacitor/preferences الگ سے انسٹال کرنا پڑتا ہے ([ذریعہ](https://unstorage.unjs.io/drivers/capacitor-preferences)، 24 دسمبر 2026) | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | ہاں۔ ڈرائیورز ایک ہی اسٹوریج انسٹنس پر جوڑے جاتے ہیں؛ نیٹو ڈرائیور صرف preferences تک ہے ([ذریعہ](https://unstorage.unjs.io/guide)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں۔ dependencies کا فیلڈ نہیں ہے؛ ہر ڈرائیور کے پیچھے کا پیکیج آپ خود انسٹال کرتے ہیں ([ذریعہ](https://registry.npmjs.org/unstorage/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | unstorage | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/unstorage/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 2.0.0-beta.0۔ 24 دسمبر 2026 کو رجسٹری کا latest ٹیگ 2.0.0-beta.0 پر تھا | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 5,594 بائٹس، minify کے بعد 18,101، ورژن 2.0.0-beta.0، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 30,061,634، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
