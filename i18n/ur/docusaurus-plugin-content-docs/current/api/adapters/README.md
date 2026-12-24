---
description: "Strata Storage کے اڈاپٹرز کا موازنہ: ہر ایک ویلیوز کہاں رکھتا ہے، کون سا پلیٹ فارم انہیں پڑھ سکتا ہے، اور چننے سے پہلے کون سی حدود جانچنی چاہییں۔"
---

# اسٹوریج اڈاپٹرز

Strata Storage مختلف اسٹوریجز پر کی/ویلیو کے وہی کام دیتا ہے۔ ویلیو کہاں رہے گی اور کون سا پلیٹ فارم اسے پڑھ سکے گا، یہ چنے ہوئے اڈاپٹر سے طے ہوتا ہے۔

## اڈاپٹرز کا نقشہ {#adapter-map}

| اڈاپٹر | کہاں چلتا ہے | کیا محفوظ کرتا ہے | سیٹ اپ |
|---|---|---|---|
| [Memory](./web/memory.md) | JavaScript رن ٹائم | عارضی ویلیوز، جو ری لوڈ پر مٹ جاتی ہیں | ڈیفالٹ ویب سیٹ میں شامل |
| [LocalStorage](./web/localstorage.md) | براؤزر کا صفحہ | ایک اوریجن کی مستقل ویلیوز | ڈیفالٹ ویب سیٹ میں شامل |
| [SessionStorage](./web/sessionstorage.md) | براؤزر کا صفحہ | ایک ٹیب کے سیشن کی ویلیوز | ڈیفالٹ ویب سیٹ میں شامل |
| [IndexedDB](./web/indexeddb.md) | براؤزر کا صفحہ | مستقل کی/ویلیو ڈیٹا | ڈیفالٹ ویب سیٹ میں شامل |
| [Cookies](./web/cookies.md) | براؤزر کا صفحہ | براؤزر cookies میں چھوٹی ویلیوز | ڈیفالٹ ویب سیٹ میں شامل |
| [Cache](./web/cache.md) | براؤزر کا صفحہ | JSON میں بدلا جا سکنے والا کی/ویلیو ڈیٹا، جو Cache API میں رہتا ہے | ڈیفالٹ ویب سیٹ میں شامل |
| [URL](./web/url.md) | براؤزر کا صفحہ | کوئری یا hash میں UI کی چھوٹی حالت، جو شیئر کی جا سکے | `URLAdapter` کو خود رجسٹر کریں |
| [Preferences](./capacitor/preferences.md) | Capacitor iOS/Android | نیٹو ایپ کی ترجیحات | Capacitor اڈاپٹرز رجسٹر کریں |
| [Secure](./capacitor/secure.md) | Capacitor iOS/Android | Keychain یا Android Keystore کی انکرپشن سے گزری ویلیوز | Capacitor اڈاپٹرز رجسٹر کریں |
| [SQLite](./capacitor/sqlite.md) | Capacitor iOS/Android | نیٹو SQLite میں کی/ویلیو ڈیٹا | Capacitor اڈاپٹرز رجسٹر کریں |
| [Filesystem](./capacitor/filesystem.md) | Capacitor iOS/Android | ہر کی کے لیے ایک JSON فائل | Capacitor اڈاپٹرز رجسٹر کریں |

براؤزر کا کوٹہ، نیٹو اسٹوریج کی حدود اور لگنے والا وقت، براؤزر، ڈیوائس، ڈیٹا کے سائز اور کام کے حساب سے بدلتے ہیں۔ یہ جدول کسی گنجائش یا رفتار کا وعدہ نہیں کرتا۔ جس جس پلیٹ فارم پر ریلیز کریں، وہاں پڑھ کر جانچیں؛ نیٹو اڈاپٹرز کے لیے [ڈیوائس پر جانچ](../../guides/platforms/device-verification.md) اب بھی ضروری ہے۔

## اڈاپٹر چنیں {#choose-an-adapter}

`defineStorage()` براؤزر کا معیاری سیٹ رجسٹر کرتا ہے اور پہلے کام پر شروع ہوتا ہے۔ `storage` کا آپشن نہ دیا جائے تو Strata کنفیگر کیے گئے `defaultStorages` کو ترتیب سے آزماتا ہے اور پہلا رجسٹر شدہ، دستیاب اڈاپٹر استعمال کرتا ہے۔ یہ اڈاپٹرز کی درجہ بندی رفتار، بھروسے یا گنجائش سے نہیں کرتا۔

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

کوئی خاص اڈاپٹر چاہیے تو اس کا نام دیں۔ متبادل کی فہرست آپ کی چنی ہوئی ترتیب میں آزمائی جاتی ہے:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

`preferences`، `secure`، `sqlite` یا `filesystem` چننے سے پہلے نیٹو اڈاپٹرز رجسٹر کریں:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

نیٹو مثال کے لیے Capacitor رن ٹائم اور ڈیوائس پر جانچ چاہیے۔ Secure اڈاپٹر پلیٹ فارم کی سہولتیں استعمال کرتا ہے، مگر Strata کے عوامی آپشنز نہ بایومیٹرک تصدیق مانگتے ہیں، نہ ہارڈویئر میں رکھی کلیدوں کا وعدہ کرتے ہیں۔ براؤزر کے ٹیسٹ کو نیٹو رویے کا ثبوت نہ سمجھیں۔

## صلاحیت کی حد {#capability-boundary}

Strata کا API کی/ویلیو کے کام دیتا ہے۔ اس کے IndexedDB اور SQLite اڈاپٹرز اپنے نیچے کے اسٹوریج سسٹم استعمال کرتے ہیں، مگر `storage` سے نیٹو ڈیٹابیس کی ٹرانزیکشنز، انڈیکس یا براہِ راست SQL نہیں ملتا۔ ان کی ضرورت ہو تو پلیٹ فارم کا API براہِ راست استعمال کریں۔ Cache اڈاپٹر ایسی ویلیوز رکھتا ہے جو JSON میں بدلی جا سکیں، `Request`/`Response` آبجیکٹس یا service worker کی ریکویسٹ کیش نہیں؛ ان کاموں کے لیے براؤزر کا Cache API براہِ راست استعمال کریں۔

اڈاپٹر رجسٹر ہونے کے بعد `storage.getCapabilities(name)` اس کی بتائی ہوئی صلاحیتیں لوٹاتا ہے۔ صلاحیت کے فلیگز اڈاپٹر کے انٹرفیس کے بارے میں بتاتے ہیں؛ وہ رن ٹائم پر دستیابی کی جانچ یا لکھ کر واپس پڑھنے کے ٹیسٹ کی جگہ نہیں لیتے۔

اپنا اڈاپٹر بنانے اور رجسٹر کرنے کے لیے [کسٹم اڈاپٹرز گائیڈ](../../guides/advanced/custom-adapters.md) دیکھیں۔ اختیاری Firebase اڈاپٹرز کے لیے [Firebase گائیڈ](../../guides/platforms/firebase.md) دیکھیں، اور سیٹ اپ کے بعد انہیں نام دے کر چنیں۔
