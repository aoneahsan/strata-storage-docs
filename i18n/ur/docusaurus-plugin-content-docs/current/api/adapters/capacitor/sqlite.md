---
description: "Strata Storage کا SQLite اڈاپٹر iOS اور Android کے نیٹو ڈیٹابیس میں کی/ویلیو ریکارڈز رکھتا ہے۔ اس میں براہِ راست SQL نہیں ملتا؛ اس صفحے پر سیٹ اپ اور حدود ہیں۔"
---

# SQLite اڈاپٹر

اختیاری Capacitor SQLite اڈاپٹر، Strata کے کی/ویلیو ریکارڈز iOS اور Android کے نیٹو SQLite ڈیٹابیس میں رکھتا ہے۔ Strata کا عوامی API کی/ویلیو پر ہی رہتا ہے: `storage` سے براہِ راست SQL، انڈیکس یا ایک ساتھ مکمل ہونے والی SQL ٹرانزیکشنز نہیں ملتیں۔

## رجسٹر کریں اور جانچیں {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

اس کے لیے چلتی ہوئی Capacitor iOS یا Android ایپ اور سنک کیا ہوا نیٹو پراجیکٹ چاہیے۔ براؤزر کے ٹیب سے نیٹو ریڈ ثابت نہیں ہو سکتی۔ ایپ دوبارہ شروع کر کے پھر پڑھیں اور [ڈیوائس پر جانچ کی گائیڈ](../../../guides/platforms/device-verification.md) پر چلیں۔

## الگ نیٹو اسٹورز {#separate-native-stores}

`SqliteAdapter` کا کنسٹرکٹر `database` اور `table` کے آپشنز لیتا ہے۔ مختلف قسم کے ڈیٹا کو واقعی الگ اسٹور چاہیے تو الگ انسٹنس استعمال کریں:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

ڈیٹابیس اور ٹیبل کے نام جانچے جاتے ہیں۔ ان میں سے کسی میں بھی صارف کا لکھا ہوا متن براہِ راست نہ ڈالیں۔ نیٹو کوڈ میں کئی اسٹورز اور ویلیو کے ریپر والی تبدیلیاں، پروڈکشن کے قابل کہے جانے سے پہلے، پراجیکٹ کی طے شدہ ڈیوائسز پر جانچی جانی باقی ہیں۔

## ڈی کوڈ کی ہوئی ویلیوز میں کوئری {#query-decoded-values}

`storage.query()` اس ویلیو کے فیلڈز دیکھتا ہے جو `get()` لوٹاتا ہے۔ یہ اصل محفوظ شدہ کی، Strata کے ریپر کے میٹا ڈیٹا یا `value.*` پاتھ میں کوئری نہیں کرتا:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

نام سے کیز ڈھونڈنے کے لیے `storage.keys(/^user:/, { storage: 'sqlite' })` استعمال کریں۔ زیرِ التوا ریکارڈ کے لیے `syncStatus` کو ویلیو کے اندر رکھیں اور `{ syncStatus: 'pending' }` سے کوئری کریں۔ Strata سے کی گئی کوئری ڈی کوڈ کیے ہوئے ریکارڈز پڑھ کر جانچتی ہے؛ یہ انڈیکس والی نیٹو SQL کوئری نہیں ہے۔ ایپ کو انڈیکس والی SQL کوئریز چاہییں تو نیٹو ڈیٹابیس کا API براہِ راست استعمال کریں۔

## سائز اور میعاد {#size-and-expiry}

نیٹو کوڈ میں `SqliteAdapter.size(true)` کیز، ویلیوز اور میٹا ڈیٹا کے بائٹس الگ الگ بتاتا ہے۔ اعداد اصل ریکارڈز اور پلیٹ فارم پر منحصر ہیں۔ Strata کے TTL کی وجہ سے میعاد ختم ہو چکی ویلیوز پڑھنے پر یوں لگتی ہیں جیسے ہیں ہی نہیں، اور `cleanupExpired()` ان کی جگہ خالی کر سکتا ہے۔ ان پر انحصار کرنے سے پہلے اپنی ڈیوائس پر جانچ لیں۔

## ٹرانزیکشن کی حد {#transaction-boundary}

اڈاپٹر اندرونی طور پر ایک ایک کر کے چلنے والا بیچ دیتا ہے، جو جتنا ہو سکے اتنا کرتا ہے؛ `capabilities.transactional` کی ویلیو false ہے۔ بعد کا کام ناکام ہو تو پہلے پکی ہو چکی لکھائی واپس نہیں ہوتی۔ کئی لکھائیوں کا ایک ساتھ کامیاب ہونا ضروری ہو تو ریکوری کا راستہ ایپ ہی میں بنائیں۔

نیٹو اسٹور، علیحدگی، میعاد اور سائز کا حساب [ڈیوائس پر جانچ](../../../guides/platforms/device-verification.md) میں ہے۔ یہ صفحہ سمولیٹر یا اصلی ڈیوائس کے کسی نتیجے کا دعویٰ نہیں کرتا۔
