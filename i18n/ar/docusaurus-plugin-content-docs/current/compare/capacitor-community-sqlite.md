---
title: "الانتقال من ‎@capacitor-community/sqlite"
sidebar_label: "من ‎@capacitor-community/sqlite"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "عندما تكون قاعدة ‎@capacitor-community/sqlite في الحقيقة جدول مفاتيح وقيم: استدعاءات SQL وبدائلها في Strata Storage، ونسخ الجدول، ومتى يكون البقاء أفضل."
---

# الانتقال من ‎@capacitor-community/sqlite

معظم التطبيقات التي تستخدم هذه الإضافة ينبغي أن تبقى عليها. فهي تقدم SQL وعمليات الربط وSQLCipher وهدف Electron، ولا يقدم محوّل `sqlite` في Strata شيئًا منها: لا يمكن كتابة SQL عليه. هذا الدليل للحالة التي يتبين فيها أن قاعدة البيانات جدول واحد من المفاتيح والقيم.

## جمل SQL وبدائلها بالمفتاح والقيمة {#sql-statements-and-their-key-value-stand-ins}

| ‎@capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`، مسح لكل القيم |

## نسخ الجدول {#copy-the-table}

يفترض هذا جدولًا باسم `kv` بعمودين نصيين `key` و`value` يحملان JSON. ينبغي تعديل SQL ليطابق الجدول الفعلي.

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

يكتب Strata في قاعدة بيانات خاصة به، هي `strata_storage` ما لم يُضبط اسم آخر، فيبقى الملف القديم كما هو حتى حذفه. إذا كانت القاعدة القديمة مشفّرة بـ SQLCipher، فتُفتح بالوضع وعبارة المرور المطابقين، ويُقرَّر أولًا كيف تُحمى القيم في الجهة الأخرى: [التشفير](../guides/features/encryption.md) في Strata ليس SQLCipher. انظر [محوّل sqlite](../api/adapters/capacitor/sqlite.md) لمعرفة ما يخزّنه.

ينبغي قراءة مفتاح منقول على [كل جهاز](../guides/platforms/device-verification.md) قبل إزالة الإضافة.

## صفحات الإضافة باختصار {#the-plugins-pages-briefly}

راجعنا صفحات الإضافة وصفحتها على npm في 24 ديسمبر 2026. ومن القدرات التي نقارنها تذكر أمرًا واحدًا: أنها تعتمد على jeep-sqlite. لا تتناول مخازن الويب ولا URL ولا Keychain ولا التخزين الآمن على Android ولا التفضيلات الأصلية ولا API مشتركًا للويب والأصلي، فلا يعرض الجدول إلا ذلك الصف. تُقرأ البقية على أنها بلا جواب، لا على أنها «لا». [التحقق من ‎@capacitor-community/sqlite مباشرة](https://github.com/capacitor-community/sqlite)، أو فتح [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite).

| المخزن أو القدرة | ‎@capacitor-community/sqlite | Strata Storage |
|---|---|---|
| بلا اعتماديات وقت التشغيل | لا. تعتمد على jeep-sqlite ([المصدر](https://registry.npmjs.org/@capacitor-community/sqlite/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | ‎@capacitor-community/sqlite | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 9.0.0 | 5.0.1 |
| حجم الحزمة | 3,776 بايت بعد gzip، و23,530 بعد التصغير، الإصدار 9.0.0، 24 ديسمبر 2026. جانب JavaScript فقط؛ والشيفرة الأصلية غير محسوبة | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 344,870، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
