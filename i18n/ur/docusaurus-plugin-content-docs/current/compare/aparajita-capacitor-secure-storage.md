---
title: "‎@aparajita/capacitor-secure-storage سے"
sidebar_label: "‎@aparajita/capacitor-secure-storage سے"
description: "SecureStorage کی کالز کی جگہ Strata Storage کا secure اڈاپٹر لائیں اور JSON ویلیوز کاپی کریں؛ اور iCloud Keychain سنک کی وجہ سے کب وہیں رہنا بہتر ہے۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# ‎@aparajita/capacitor-secure-storage سے منتقلی

اگر آپ iCloud Keychain سنک یا ہر چیز کے لیے الگ keychain رسائی استعمال کرتے ہیں تو وہیں رہیں۔ Strata کے `secure` اڈاپٹر میں دونوں نہیں ہیں، اور کاپی کرنے سے یہ ساتھ نہیں آئیں گے۔ ان کی ضرورت نہ ہو تو منتقلی تب فائدہ دیتی ہے جب محفوظ اسٹور ان کئی اسٹورز میں سے ایک ہو جن میں آپ کی ایپ لکھتی ہے۔

## محفوظ کالز، اسٹور کے نام کے ساتھ {#secure-calls-with-the-store-named}

| ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | ہر کال پر `{ namespace }` |

دونوں JSON جیسا ڈیٹا لیتے ہیں، اس لیے ویلیوز کی شکل بدلنے کی ضرورت نہیں۔

## ڈیوائس پر کاپی کریں {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

پرانے پلگ اِن پر کی کا سابقہ یا سنک کا آپشن سیٹ کیا تھا تو یہ کوڈ چلنے سے پہلے وہی دوبارہ سیٹ کریں: `keys()` صرف موجودہ سابقے والی کیز دکھاتا ہے۔

## ویب پر {#on-the-web}

پلگ اِن کی README کہتی ہے کہ اسے ویب پر پروڈکشن میں استعمال نہ کریں۔ Strata میں بھی `secure` اڈاپٹر صرف نیٹو ہے۔ ویب بلڈ کے لیے براؤزر کی کوئی اسٹوریج چنیں اور [انکرپشن](../guides/features/encryption.md) آن کریں۔ انکرپشن کو کہیں سے پاس ورڈ چاہیے، اور جو پاس ورڈ بنڈل کے اندر بھیجا جائے وہ کسی چیز کو محفوظ نہیں کرتا، اس لیے یہ ڈیزائن کا فیصلہ آپ کو خود کرنا ہوگا۔

بعد کی کسی ریلیز میں پرانے اندراج صاف کرنے سے پہلے منتقل کی ہوئی ویلیوز [ہر ڈیوائس](../guides/platforms/device-verification.md) پر جانچیں۔

## README اور npm کا اندراج کیا کہتے ہیں {#what-the-readme-and-npm-entry-say}

24 دسمبر 2026 کو پلگ اِن کی README اور npm کے اندراج سے جانچا گیا۔ جس سطر میں “جو صفحات ہم نے دیکھے ان پر درج نہیں” لکھا ہے، وہاں ان صفحات نے ہاں یا نہیں، کچھ بھی نہیں کہا۔ [‎@aparajita/capacitor-secure-storage کو خود دیکھیں](https://github.com/aparajita/capacitor-secure-storage)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage) کھولیں۔

| اسٹور یا صلاحیت | ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | جزوی۔ ویب پر ڈیٹا صرف ڈی بگنگ کے لیے، انکرپشن کے بغیر localStorage میں رکھا جاتا ہے؛ README کہتی ہے کہ اسے ویب پر پروڈکشن میں استعمال نہ کریں ([ذریعہ](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| IndexedDB | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| sessionStorage | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| Cookies | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| URL پیرامیٹرز بطور اسٹور | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| iOS Keychain | ہاں ([ذریعہ](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| Android کی محفوظ اسٹوریج (Keystore پر مبنی) | ہاں ([ذریعہ](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| نیٹو preferences (UserDefaults / SharedPreferences) | جو صفحات ہم نے دیکھے ان پر درج نہیں | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | جزوی۔ ایک API، مگر صرف محفوظ اسٹور کے لیے ([ذریعہ](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں۔ 9.0.0 سے ‎@capacitor/core ایک peer ڈیپنڈنسی ہے ([ذریعہ](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 9.0.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 1,684 بائٹس، minify کے بعد 5,023، ورژن 9.0.0، 24 دسمبر 2026۔ صرف JavaScript والا حصہ؛ نیٹو کوڈ شمار نہیں ہوا | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 677,217، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
