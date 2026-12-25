---
title: "‎@capacitor-community/sqlite سے منتقل ہوں"
sidebar_label: "‎@capacitor-community/sqlite سے"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "جب ‎@capacitor-community/sqlite کا ڈیٹابیس اصل میں کی/ویلیو ٹیبل ہو: SQL کالز اور Strata Storage میں ان کے بدل، ٹیبل کی کاپی، اور کب منتقل نہ ہوں۔"
---

# ‎@capacitor-community/sqlite سے منتقلی

یہ پلگ اِن استعمال کرنے والی زیادہ تر ایپس کو اسی پر رہنا چاہیے۔ اس میں SQL،‏ joins،‏ SQLCipher اور Electron کی سپورٹ ملتی ہے، اور Strata کے `sqlite` اڈاپٹر میں ان میں سے کچھ نہیں: اس پر SQL نہیں لکھی جا سکتی۔ یہ گائیڈ اس صورت کے لیے ہے جب آپ کا ڈیٹابیس آخر میں ایک ہی کی/ویلیو ٹیبل نکلا ہو۔

## SQL کی کالز اور ان کے کی/ویلیو بدل {#sql-statements-and-their-key-value-stand-ins}

| ‎@capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`، ہر ویلیو کو دیکھتا ہے |

## ٹیبل کاپی کریں {#copy-the-table}

یہاں فرض کیا گیا ہے کہ ٹیبل کا نام `kv` ہے اور اس میں `key` اور `value` نام کے ٹیکسٹ کالم ہیں جن میں JSON ہے۔ SQL کو اپنی ٹیبل کے مطابق بدل لیں۔

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata اپنے الگ ڈیٹابیس میں لکھتا ہے، جس کا نام `strata_storage` ہے جب تک آپ کوئی اور کنفیگر نہ کریں، اس لیے پرانی فائل آپ کے مٹانے تک جوں کی توں رہتی ہے۔ پرانا ڈیٹابیس SQLCipher سے انکرپٹ ہو تو اسے درست موڈ اور پاس فریز سے کھولیں، اور پہلے طے کر لیں کہ نئی جگہ ویلیوز کیسے محفوظ رہیں گی: Strata کی [انکرپشن](../guides/features/encryption.md) SQLCipher نہیں ہے۔ کیا محفوظ ہوتا ہے، یہ [sqlite اڈاپٹر](../api/adapters/capacitor/sqlite.md) میں دیکھیں۔

پلگ اِن ہٹانے سے پہلے منتقل کی ہوئی کوئی کی [ہر ڈیوائس](../guides/platforms/device-verification.md) پر پڑھ کر دیکھیں۔

## پلگ اِن کے صفحات، مختصراً {#the-plugins-pages-briefly}

ہم نے پلگ اِن کے صفحات اور npm کا اندراج 24 دسمبر 2026 کو دیکھا۔ جن صلاحیتوں کا ہم موازنہ کرتے ہیں، ان میں سے وہ ایک ہی بات بتاتے ہیں: یہ jeep-sqlite پر منحصر ہے۔ ویب اسٹورز، URL،‏ Keychain،‏ Android کی محفوظ اسٹوریج، نیٹو preferences اور ویب اور نیٹو کے مشترکہ API کا ذکر نہیں، اس لیے جدول میں صرف وہی سطر ہے۔ باقی کو “نہیں” نہ سمجھیں، ان کا جواب ملا ہی نہیں۔ [‎@capacitor-community/sqlite کو خود دیکھیں](https://github.com/capacitor-community/sqlite)، یا [آمنے سامنے موازنے کا صفحہ](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite) کھولیں۔

| اسٹور یا صلاحیت | ‎@capacitor-community/sqlite | Strata Storage |
|---|---|---|
| کوئی رن ٹائم ڈیپنڈنسی نہیں | نہیں۔ jeep-sqlite پر منحصر ہے ([ذریعہ](https://registry.npmjs.org/@capacitor-community/sqlite/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | ‎@capacitor-community/sqlite | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 9.0.0 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 3,776 بائٹس، minify کے بعد 23,530، ورژن 9.0.0، 24 دسمبر 2026۔ صرف JavaScript والا حصہ؛ نیٹو کوڈ شمار نہیں ہوا | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 344,870، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
