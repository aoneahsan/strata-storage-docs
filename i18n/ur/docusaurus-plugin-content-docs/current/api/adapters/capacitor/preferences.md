---
description: "Strata Storage سے ایپ کی چھوٹی سیٹنگز نیٹو ترجیحات میں رکھیں: iOS پر UserDefaults،‏ Android پر SharedPreferences۔ سیٹ اپ، کنفیگریشن اور ڈیوائس کی جانچ۔"
---

# Preferences اڈاپٹر

Capacitor کے ذریعے ایپ کی چھوٹی سیٹنگز iOS اور Android کی نیٹو ترجیحات میں رکھیں۔

## سیٹ اپ {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

نیٹو Capacitor ایپ میں اسٹوریج کے پہلے نیٹو کام سے پہلے `registerCapacitorAdapters` کال کریں۔ براؤزر میں یہ فنکشن نیٹو اڈاپٹرز رجسٹر کیے بغیر لوٹ آتا ہے۔

## کنفیگریشن {#configuration}

`StrataConfig.adapters.preferences` ایک بولین لیتا ہے۔ اس میں App Group، کی کے سابقے یا iCloud سنک کا آپشن نہیں ہے۔ کیز کے گروپ الگ رکھنے ہوں تو انسٹنس کا `namespace` استعمال کریں۔

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

بڑے ریکارڈز کے لیے [SQLite اڈاپٹر](./sqlite.md) یا [Filesystem اڈاپٹر](./filesystem.md) استعمال کریں۔ حساس ویلیوز کے لیے [Secure اڈاپٹر](./secure.md) استعمال کریں۔

## جانچ {#verification}

نیٹو پڑھنے، لکھنے، برقرار رہنے اور دستیابی کی جانچ اب بھی iOS اور Android ڈیوائسز پر کرنی ہوگی۔ [ڈیوائس پر جانچ کی گائیڈ](../../../guides/platforms/device-verification.md) دیکھیں۔
