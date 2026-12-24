---
description: "Strata Storage کے secure اڈاپٹر سے حساس ویلیوز iOS Keychain یا Android Keystore کی انکرپشن میں رکھیں: سیٹ اپ، کنفیگریشن اور حدود۔"
---

# Secure Storage اڈاپٹر

Capacitor ایپ میں Strata Storage کے نیٹو secure اڈاپٹر سے حساس ویلیوز رکھیں۔

## سیٹ اپ {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

پہلے نیٹو کام سے پہلے `registerCapacitorAdapters` کال کریں۔ براؤزر میں چلنے پر یہ کوئی نیٹو اڈاپٹر رجسٹر نہیں کرتا۔

## کنفیگریشن اور حدود {#configuration-and-limits}

`StrataConfig.adapters.secure` ایک بولین لیتا ہے۔ ہر کام کے `StorageOptions` میں `storage`، `ttl`، `encrypt` اور Strata کے باقی عام آپشنز چلتے ہیں۔ اس میں Keychain تک رسائی کی سیٹنگ، بایومیٹرک کی شرط یا تصدیق کا پیغام **نہیں** ملتا۔ بایومیٹرک تصدیق والے کام کے لیے اس اڈاپٹر پر انحصار نہ کریں۔

محفوظ ویلیوز کو لاگ اِن معلومات کی طرح سنبھالیں: کیز کو ایپ تک محدود رکھیں، جہاں مناسب ہو وہاں چھوٹا TTL رکھیں، اور سائن آؤٹ پر انہیں ہٹا دیں۔ نیٹو رویے اور برقرار رہنے کی جانچ iOS اور Android ڈیوائسز پر کرنی ہوگی؛ [ڈیوائس پر جانچ کی گائیڈ](../../../guides/platforms/device-verification.md) دیکھیں۔

## یہ بھی دیکھیں {#see-also}

- [Capacitor پلیٹ فارم گائیڈ](../../../guides/platforms/capacitor.md)
- [انکرپشن گائیڈ](../../../guides/features/encryption.md)
