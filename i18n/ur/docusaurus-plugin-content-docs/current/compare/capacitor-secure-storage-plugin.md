---
title: "capacitor-secure-storage-plugin سے"
sidebar_label: "capacitor-secure-storage-plugin سے"
description: "SecureStoragePlugin کی کالز کی جگہ Strata Storage کا secure اڈاپٹر لائیں اور راز ڈیوائس پر ہی کاپی کریں؛ اس اڈاپٹر کی حدود کے ساتھ۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# capacitor-secure-storage-plugin سے منتقلی

یہ پلگ اِن ایک ہی کام کرتا ہے: سٹرنگ کی شکل کے راز Keychain میں اور Keystore پر مبنی preferences میں رکھنا۔ آپ کی ایپ بس یہی رکھتی ہے تو اسی پر رہیں۔ بدلیں تب، جب محفوظ اسٹور دوسرے اسٹورز کے ساتھ ہو اور آپ سب کے لیے ایک ہی طرح کی کال چاہیں۔

## `{ value }` کا ریپر کھولنا {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })`، `{ value }` لوٹاتا ہے | `storage.get(key, { storage: 'secure' })` ویلیو لوٹاتا ہے |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()`، `{ value }` لوٹاتا ہے | `storage.keys(undefined, { storage: 'secure' })` فہرست لوٹاتا ہے |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

یہاں کی نہ ہو تو `get()`، `null` لوٹاتا ہے۔ آپ کا کوڈ کی کا نہ ہونا پلگ اِن کی ریجیکشن پکڑ کر پہچانتا ہے تو وہ جانچ بدل دیں۔

## ڈیوائس پر کاپی کریں {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

کاپی آزماتے وقت یہ ویلیوز لاگ نہ کریں۔ انسٹال کرنے کے بعد `npx cap sync` چلائیں، ورنہ نیٹو ماڈیول آپ کے پراجیکٹس تک نہیں پہنچتا۔

## یہ حدود پہلے پڑھیں {#limits-to-read-first}

`secure` اڈاپٹر میں Keychain کی رسائی کی سطح، بایومیٹرک کی شرط یا تصدیق کے پیغام کا کوئی آپشن نہیں ہے ([secure اڈاپٹر](../api/adapters/capacitor/secure.md))۔ یہ بھی صرف نیٹو ہے۔ براؤزر میں چلانے سے اس کی جانچ نہیں ہوتی، اس لیے ریڈ [ہر ڈیوائس](../guides/platforms/device-verification.md) پر دیکھیں، اور اس کے بعد ہی، بعد کی کسی ریلیز میں، `SecureStoragePlugin.clear()` سے پلگ اِن کے اندراج ہٹائیں۔

## پلگ اِن، اس کی README کے مطابق {#the-plugin-per-its-readme}

README اور npm کے اندراج سے، 24 دسمبر 2026۔ پانچ سطروں میں “جو صفحات ہم نے دیکھے ان پر درج نہیں” لکھا ہے: پلگ اِن کے صفحات ان کا ذکر نہیں کرتے، اور اس سے یہ پتا نہیں چلتا کہ وہ ایسا کر سکتا ہے یا نہیں۔ [capacitor-secure-storage-plugin کو خود دیکھیں](https://github.com/martinkasa/capacitor-secure-storage-plugin)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin) کھولیں۔

| اسٹور یا صلاحیت | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | جزوی۔ ویب پر ویلیوز base64 میں انکوڈ ہو کر localStorage میں جاتی ہیں؛ README کہتی ہے کہ براؤزر میں محفوظ اسٹوریج نہیں ہوتی ([ذریعہ](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| IndexedDB | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| sessionStorage | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| Cookies | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| URL پیرامیٹرز بطور اسٹور | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| iOS Keychain | ہاں ([ذریعہ](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| Android کی محفوظ اسٹوریج (Keystore پر مبنی) | ہاں ([ذریعہ](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| نیٹو preferences (UserDefaults / SharedPreferences) | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | جزوی۔ ایک API، مگر صرف محفوظ اسٹور کے لیے، سٹرنگ ویلیوز ([ذریعہ](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں۔ ‎@capacitor/core ایک peer ڈیپنڈنسی ہے ([ذریعہ](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 0.15.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 657 بائٹس، minify کے بعد 1,424، ورژن 0.15.0، 24 دسمبر 2026۔ صرف JavaScript والا حصہ؛ نیٹو کوڈ شمار نہیں ہوا | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 360,708، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
