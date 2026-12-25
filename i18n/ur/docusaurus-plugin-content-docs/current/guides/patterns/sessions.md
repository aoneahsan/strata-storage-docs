---
title: "سیشن کی حالت کے طریقے"
topics: [session, ttl, web]
description: "سیشن کی کلائنٹ والی حالت Strata Storage میں رکھیں، ایک ٹیب تک یا ری لوڈ کے بعد بھی؛ سائن آؤٹ پر صاف کریں، اور لاگ اِن اور اجازتیں سرور پر چھوڑیں۔"
---

# سیشن کی حالت کے طریقے

Strata Storage براؤزر کے ایک ٹیب کے لیے یا ری لوڈ کے بعد بھی **کلائنٹ کی طرف کی حالت** رکھ سکتا ہے۔ یہ سرور کا لاگ اِن سیشن نہ بناتا ہے، نہ جانچتا ہے، نہ منسوخ کرتا ہے، نہ سنک کرتا ہے۔ لاگ اِن کی تصدیق اور اجازتیں سرور پر رکھیں؛ ایپ کو براؤزر کے سیشن کی لاگ اِن معلومات چاہییں تو وہیں سے `HttpOnly` cookie جاری کریں۔

## ایک ٹیب تک کی حالت {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` اسی ٹیب میں ری لوڈ کے بعد بھی رہتا ہے، مگر ایک ہی ٹیب تک محدود ہے۔ ٹیب بند ہونے کے بعد بھی حالت رکھنی ہو تو `localStorage` یا `indexedDB` نام دے کر چنیں، اور یہ دھیان میں رکھیں کہ ڈیٹا زیادہ عرصے رہے گا۔

## سائن آؤٹ پر صفائی {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

سرور لاگ اِن سیشن ختم کر دے تو اس کے بعد سائن آؤٹ پر ایپ کی حالت صاف کریں۔ ملنے والی تمام کیز اسی انسٹنس کی ہوں تو `clear({ storage: 'sessionStorage', prefix: 'draft:' })` بھی استعمال ہو سکتا ہے۔

## نیٹو حالت {#native-state}

Capacitor ایپ `registerCapacitorAdapters(storage)` کال کرنے کے بعد حساس مقامی ویلیو کے لیے `secure` چن سکتی ہے۔ عوامی `StorageOptions` میں بایومیٹرک تصدیق کے پیغام یا Keychain کی رسائی کی سطح کا آپشن نہیں ہے؛ کیا سپورٹ ہے اور کیا نہیں، یہ [iOS](../platforms/ios.md) اور [Android](../platforms/android.md) کی گائیڈز میں ہے۔ نیٹو اسٹوریج کا برقرار رہنا ڈیوائس پر جانچیں۔

## یہ بھی دیکھیں {#see-also}

- [TTL گائیڈ](../features/ttl.md)
- [سنک گائیڈ](../features/sync.md)
- [صارف کی تصدیق کی مثال](../../examples/user-auth.md)
- [خریداری کی مقامی ٹوکری](../../examples/shopping-cart.md)
