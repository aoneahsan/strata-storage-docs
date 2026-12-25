---
title: "localForage سے Strata Storage پر منتقلی"
sidebar_label: "localForage سے"
description: "localForage کے getItem اور setItem کی جگہ Strata Storage کی کالز لائیں، موجودہ IndexedDB ویلیوز کاپی کریں، اور پرانا اسٹور صاف کرنے سے پہلے انہیں جانچیں۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# localForage سے منتقلی

localForage اور Strata Storage دونوں IndexedDB پر اے سنکرونس کی/ویلیو کالز دیتے ہیں۔ آپ کی ایپ صرف براؤزر میں چلتی ہے اور آپ localForage سے مطمئن ہیں تو منتقل ہونے کی کوئی وجہ نہیں۔ فائدہ تب شروع ہوتا ہے جب وہی کوڈ Capacitor میں بھی چلے، یا آپ `sessionStorage`، cookies یا URL تک اسی کال سے پہنچنا چاہیں۔

## localForage کی کالز، نئے ناموں سے {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

یہاں `iterate()` نہیں ہے: `keys()` اور `get()` کو لوپ میں کال کریں، یا ویلیو کے کسی فیلڈ سے چھاننا ہو تو [`query()`](../guides/features/queries.md) استعمال کریں۔

## موجودہ ویلیوز ساتھ لائیں {#carry-existing-values-over}

دونوں لائبریریوں کا ڈیٹابیس ایک نہیں ہے۔ Strata کا IndexedDB اڈاپٹر اپنا ڈیٹابیس کھولتا ہے (`StrataStorage`، جب تک آپ `dbName` کنفیگر نہ کریں)، اس لیے موجودہ ویلیوز ایک بار کاپی کرنی ہوں گی۔ یہ کوڈ ایپ کے آغاز پر چلائیں، اس سے پہلے کہ کوئی چیز منتقل ہونے والی کیز پڑھے۔

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

فلیگ سب سے آخر میں لکھا جاتا ہے، اس لیے ٹیب بیچ میں بند ہو جائے تو اگلی بار کاپی دوبارہ چلتی ہے، باقی رہ جانے والا ڈیٹا چھوٹتا نہیں۔

## پرانا اسٹور صاف کرنے سے پہلے {#before-you-clear-the-old-store}

چند اصل کیز `storage.get()` سے واپس پڑھیں۔ آپ `Blob` ویلیوز رکھتے ہیں تو ان میں سے بھی ایک پڑھیں: IndexedDB اسے رکھ سکتا ہے، متبادل کے طور پر آنے والا `localStorage` نہیں۔ تسلی ہو جائے تو `await localforage.clear()` بعد کی کسی ریلیز میں بھیجیں، تاکہ رول بیک کرنا پڑے تو ڈیٹا موجود ہو۔

نیٹو اسٹورز شامل کرنا ایک الگ قدم ہے: [Capacitor سیٹ اپ](../migration.md#capacitor-setup) دیکھیں اور ریڈ کو [ڈیوائس](../guides/platforms/device-verification.md) پر جانچیں۔

## localForage کے صفحات کیا کہتے ہیں {#what-localforages-pages-say}

localForage کی README اور اس کے npm اندراج سے 24 دسمبر 2026 کو پڑھا گیا۔ دونوں میں sessionStorage،‏ cookies،‏ URL،‏ iOS Keychain،‏ Android کی محفوظ اسٹوریج یا نیٹو preferences کا کوئی ذکر نہیں، اس لیے وہ سطریں شامل نہیں کی گئیں؛ Strata میں ہر ایک کا اڈاپٹر ہے۔ یہ خاموشی اس بات کا ثبوت نہیں کہ لائبریری یہ کام نہیں کر سکتی۔ تصدیق کے لیے [localForage کو خود دیکھیں](https://github.com/localForage/localForage)، یا [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/localforage) پر موازنہ کریں۔

| اسٹور یا صلاحیت | localForage | Strata Storage |
|---|---|---|
| localStorage | ہاں ([ذریعہ](https://github.com/localForage/localForage/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| IndexedDB | ہاں ([ذریعہ](https://github.com/localForage/localForage/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | نہیں۔ README کہتی ہے کہ یہ براؤزر میں چلنے کے لیے بنی ہے؛ کسی نیٹو اسٹور کا ذکر نہیں ([ذریعہ](https://github.com/localForage/localForage/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | نہیں۔ lie پر منحصر ہے ([ذریعہ](https://registry.npmjs.org/localforage/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | localForage | Strata Storage |
|---|---|---|
| لائسنس | Apache-2.0 ([ذریعہ](https://registry.npmjs.org/localforage/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 1.10.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 9,904 بائٹس، minify کے بعد 30,559، ورژن 1.10.0، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 10,120,037، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
