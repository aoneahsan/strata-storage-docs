---
title: "‎@ionic/storage سے منتقل ہوں"
sidebar_label: "‎@ionic/storage سے"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "‎@ionic/storage سے Strata Storage پر آئیں: create()‎ کے سوا ہر کال کا سیدھا بدل، موجودہ کیز کی کاپی، اور نیٹو اسٹورز اور انکرپشن کا موازنہ۔"
---

# ‎@ionic/storage سے منتقلی

`@ionic/storage`، localForage پر بنا ہے اور اس کی کی/ویلیو شکل بھی یہی ہے، اس لیے ہر کال کا سیدھا بدل موجود ہے۔ آپ Ionic کا Angular ماڈیول استعمال کرتے ہیں اور Ionic Secure Storage لینے کا ارادہ ہے تو وہیں رہنا معقول ہے۔ Strata تب زیادہ موزوں ہے جب آپ انکرپشن اور نیٹو اسٹورز ایک ہی پیکیج سے، الگ ڈرائیور جوڑے بغیر چاہیں۔

## `create()` کے سوا ہر کال کا بدل {#one-to-one-apart-from-create}

| ‎@ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | ضرورت نہیں: انسٹنس پہلے استعمال پر شروع ہوتا ہے |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` اور `get()`، لوپ میں |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## موجودہ کیز کاپی کریں {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

آپ نے اپنا `name`، `storeName` یا `driverOrder` کنفیگر کیا تھا تو وہی آپشنز `new Storage()` کو دیں، ورنہ خالی اسٹور کھلے گا اور کچھ کاپی نہیں ہوگا۔ اسے ڈیوائس پر ایپ کے اندر چلائیں، کیونکہ پرانا ڈیٹا وہیں ہے۔

## نیٹو اسٹورز اور انکرپشن {#native-stores-and-encryption}

نیٹو بلڈ میں اڈاپٹرز رجسٹر کریں اور ہر کال پر `sqlite`، `preferences` یا `secure` چنیں ([Capacitor سیٹ اپ](../migration.md#capacitor-setup))۔ انکرپشن پیکیج کا حصہ ہے اور ڈیفالٹ طور پر بند ہے: `set()` پر `{ encrypt: true }` دیں، اور پاس ورڈ انسٹنس کی `encryption` کنفیگریشن میں ([انکرپشن گائیڈ](../guides/features/encryption.md))۔ اس کا فارمیٹ Ionic Secure Storage سے مختلف ہے، اس لیے وہاں انکرپٹ کی ہوئی چیز پہلے اسی پروڈکٹ سے پڑھنی ہوگی۔

## ‎@ionic/storage کی README میں جو پڑھا {#read-from-ionicstorages-readme}

24 دسمبر 2026 کو جیسا پڑھا گیا۔ README اور npm کے اندراج میں localStorage،‏ IndexedDB، ڈرائیور والا API اور localforage کی ڈیپنڈنسی ہے۔ sessionStorage،‏ cookies،‏ URL،‏ Keychain،‏ Android کی محفوظ اسٹوریج یا نیٹو preferences کا ذکر نہیں، اس لیے وہ سطریں شامل نہیں کی گئیں۔ [‎@ionic/storage کو خود دیکھیں](https://github.com/ionic-team/ionic-storage)، یا [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/ionic-storage) پر موازنہ کریں۔

| اسٹور یا صلاحیت | ‎@ionic/storage | Strata Storage |
|---|---|---|
| localStorage | ہاں ([ذریعہ](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| IndexedDB | ہاں ([ذریعہ](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| ایک API کے پیچھے ویب اور نیٹو اسٹورز | جزوی۔ ڈرائیورز کی ترتیب کے ساتھ ایک API؛ نیٹو SQLite کے لیے الگ سے انسٹال کیا ہوا Cordova ڈرائیور یا Ionic Secure Storage چاہیے ([ذریعہ](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | نہیں۔ localforage پر منحصر ہے ([ذریعہ](https://registry.npmjs.org/@ionic/storage/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | ‎@ionic/storage | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 4.0.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 10,394 بائٹس، minify کے بعد 31,983، ورژن 4.0.0، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 149,004، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
