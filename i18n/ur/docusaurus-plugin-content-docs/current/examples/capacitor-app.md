---
description: "Capacitor ایپ کے لیے Strata Storage انسٹنس: نیٹو اڈاپٹرز رجسٹر کریں، ہر پلیٹ فارم کی اسٹوریج چنیں، ایپ کی حالت رکھیں اور iOS یا Android فون پر جانچیں۔"
---

# Capacitor ایپ کی مثالیں

Capacitor ایپ نیٹو اڈاپٹرز رجسٹر کرنے کے بعد ویب، iOS اور Android پر وہی `set()` اور `get()` کالز استعمال کر سکتی ہے۔ براؤزر کا بلڈ ویب اڈاپٹرز کو آزماتا ہے؛ نیٹو اسٹوریج کا برقرار رہنا ڈیوائس پر جانچنا ہوگا۔

## Capacitor کا بنیادی سیٹ اپ {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

یہ انسٹنس ایپ کے آغاز میں ایک بار بنائیں اور تمام اسکرینوں کو یہی دیں۔ پہلے نیٹو کام سے پہلے `registerCapacitorAdapters()` کال کریں۔

## پلیٹ فارم کے حساب سے اسٹوریج {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

عام براؤزر میں نام دے کر چنی گئی نیٹو اسٹوریج دستیاب نہیں ہوتی۔ مشترکہ کوڈ کے لیے براؤزر کا متبادل چنیں؛ نیٹو دستیابی اور لکھ کر واپس پڑھنا دونوں ڈیوائسز پر جانچیں۔

## بایومیٹرک تصدیق {#biometric-authentication}

Strata کے `secure` اڈاپٹر میں نہ بایومیٹرک تصدیق کا پیغام ہے، نہ `biometricOnly` کا آپشن۔ ایپ کو بایومیٹرک جانچ چاہیے تو تصدیق کا الگ طریقہ خود چننا اور جانچنا ہوگا۔ وہ جانچ اس بات کی ضمانت نہیں کہ Strata سے لکھی ہوئی ویلیو بعد میں پڑھتے وقت بھی بایومیٹرک کے پیچھے رہے گی۔

## ایپ کی حالت برقرار رکھنا {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

دوبارہ شروع ہونے پر ڈیٹا کا رہنا اور ہر اڈاپٹر جانچنے کے لیے [ڈیوائس پر جانچ کی گائیڈ](../guides/platforms/device-verification.md) استعمال کریں۔ ڈیٹا کا پائیدار ہونا ضروری ہو تو لکھائی مکمل ہونے کا انتظار کریں؛ ایپ کی حالت کا ایونٹ اس کی جگہ نہیں لیتا۔

## یہ بھی دیکھیں {#see-also}

- [Capacitor پلیٹ فارم گائیڈ](../guides/platforms/capacitor.md)
- [نیٹو اڈاپٹرز کا حوالہ](../api/adapters/README.md)
