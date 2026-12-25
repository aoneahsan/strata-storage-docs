---
title: "‎@capacitor/preferences سے منتقل ہوں"
sidebar_label: "‎@capacitor/preferences سے"
description: "Capacitor Preferences کی کالز کی جگہ Strata Storage کا preferences اڈاپٹر لائیں، ویلیوز کو سٹرنگ بنانا چھوڑیں، اور موجودہ کیز ڈیوائس پر کاپی کریں۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# ‎@capacitor/preferences سے منتقلی

`@capacitor/preferences` سٹرنگ ویلیوز کو UserDefaults،‏ SharedPreferences اور ویب پر `localStorage` میں رکھتا ہے۔ چند سٹرنگ سیٹنگز کے لیے یہ سب سے سادہ انتخاب ہے، اور Capacitor کی ٹیم خود اسے سنبھالتی ہے۔ بدلنے کا فائدہ تب ہے جب preferences کئی اسٹورز میں سے ایک رہ جائیں، یا جب `JSON.stringify` لکھ لکھ کر جی بھر جائے۔

## `{ key }` کے ریپر کے بغیر Preferences کی کالز {#preferences-calls-without-the--key--wrapper}

| ‎@capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })`، `{ value }` لوٹاتا ہے | `storage.get(key, { storage: 'preferences' })` ویلیو لوٹاتا ہے |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()`، `{ keys }` لوٹاتا ہے | `storage.keys(undefined, { storage: 'preferences' })` فہرست لوٹاتا ہے |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

ویلیوز کا سٹرنگ ہونا ضروری نہیں۔ آبجیکٹ رکھیں تو آبجیکٹ ہی واپس ملتا ہے۔

## سیٹ اپ اور کاپی {#setup-and-copy}

نیٹو اڈاپٹرز رن ٹائم پر رجسٹر ہوتے ہیں، اور پیکیج انسٹال کرنے کے بعد `npx cap sync` چلانا ضروری ہے۔ اس کے بغیر نیٹو ماڈیول آپ کے iOS اور Android پراجیکٹس تک نہیں پہنچتا۔

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

یہ کوڈ ہر ویلیو کو اسی سٹرنگ کی شکل میں کاپی کرتا ہے جس میں وہ تھی۔ آپ نے JSON رکھا تھا تو پہلے اس پر `JSON.parse` چلائیں، تاکہ سٹرنگ بنانے کا سلسلہ آگے نہ چلے۔

یہ نہ سمجھیں کہ پرانی اور نئی کیز ایک ہی اندراج ہیں، چاہے دونوں UserDefaults یا SharedPreferences میں ہی پہنچتی ہوں۔ کاپی کریں، پھر واپس پڑھ کر دیکھیں۔

## ڈیوائس پر جانچیں {#check-it-on-a-device}

براؤزر میں چلانے سے `localStorage` کی جانچ ہوتی ہے، نیٹو راستے کی نہیں۔ پرانے ڈیٹا والا بلڈ انسٹال کریں، نئے پر اپ ڈیٹ کریں، اور منتقل کی ہوئی کی iOS اور Android دونوں پر پڑھیں ([ڈیوائس پر جانچ](../guides/platforms/device-verification.md))۔ پلگ اِن بعد کی کسی ریلیز میں ہٹائیں۔

## Capacitor کی ڈاکس کیا کہتی ہیں {#what-the-capacitor-docs-say}

Capacitor ڈاکس کے صفحے اور npm رجسٹری پر 24 دسمبر 2026 کو پڑھا گیا۔ ان میں IndexedDB،‏ sessionStorage،‏ cookies،‏ URL،‏ iOS Keychain یا Android کی محفوظ اسٹوریج کا ذکر نہیں، اس لیے وہ سطریں شامل نہیں کی گئیں۔ [‎@capacitor/preferences کو خود دیکھیں](https://capacitorjs.com/docs/apis/preferences)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/capacitor-preferences) کھولیں۔

| اسٹور یا صلاحیت | ‎@capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | جزوی۔ PWA کے طور پر چلنے پر متبادل کے طور پر استعمال ہوتا ہے، براہِ راست چنا نہیں جاتا ([ذریعہ](https://capacitorjs.com/docs/apis/preferences)، 24 دسمبر 2026) | ہاں |
| نیٹو preferences (UserDefaults / SharedPreferences) | ہاں ([ذریعہ](https://capacitorjs.com/docs/apis/preferences)، 24 دسمبر 2026) | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | جزوی۔ ہر پلیٹ فارم پر ایک اسٹور، اس کے لیے ایک API، صرف سٹرنگ ویلیوز؛ صفحہ کہتا ہے کہ یہ مقامی ڈیٹابیس کے طور پر استعمال کے لیے نہیں ہے ([ذریعہ](https://capacitorjs.com/docs/apis/preferences)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں۔ ‎@capacitor/core ایک peer ڈیپنڈنسی ہے ([ذریعہ](https://registry.npmjs.org/@capacitor/preferences/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | ‎@capacitor/preferences | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 9.0.3 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 807 بائٹس، minify کے بعد 1,641، ورژن 9.0.3، 24 دسمبر 2026۔ صرف JavaScript والا حصہ؛ نیٹو کوڈ شمار نہیں ہوا | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 1,887,294، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
