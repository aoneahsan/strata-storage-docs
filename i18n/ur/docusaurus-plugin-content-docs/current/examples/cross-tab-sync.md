---
description: "Strata Storage کے تبدیلی کے ایونٹس سے تھیم کو تمام ٹیبز میں تازہ رکھیں۔ اطلاع سے نہ لکھائیاں ایک ساتھ مکمل ہوتی ہیں، نہ سائن اِن کا سیشن سنک ہوتا ہے۔"
---

# ٹیبز کے درمیان تبدیلی کی مثالیں

سپورٹ شدہ مشترکہ اڈاپٹر میں تبدیلی ہو تو Strata دوسرے براؤزر ٹیب کو خبر دے سکتا ہے۔ اس اطلاع سے صفحہ خود کو تازہ کر سکتا ہے؛ مگر اس سے ایک ہی وقت کی دو لکھائیاں ایک نہیں بنتیں اور نہ سائن اِن کیا ہوا سیشن سنک ہوتا ہے۔

## تھیم کو تازہ رکھیں {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

جس ٹیب کو دوسرے ٹیب کا ایونٹ ملے، وہ ویلیو دوبارہ پڑھتا ہے؛ ایونٹ خود کوئی پائیدار ریکارڈ نہیں ہے۔ اپنے مطلوبہ براؤزر میں دو اصل ٹیبز اور ری لوڈ کے ساتھ آزمائیں۔

## تصدیق کی حد {#authentication-boundary}

لاگ اِن معلومات اور سیشن کا درست ہونا اپنے سرور یا شناخت فراہم کرنے والی سروس کے پاس رکھیں۔ تصدیقی ٹوکن نہ `localStorage` میں رکھیں، نہ Strata سے دوسرے ٹیبز کو بھیجیں۔ سیشن پہلے سے سرور کے پاس ہو تو آپ ایسا اشارہ بھیج سکتے ہیں جس میں کوئی راز نہ ہو، اور دوسرے ٹیبز میں سرور سے دوبارہ پوچھ سکتے ہیں:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

اشارہ کسی ٹیب کو لاگ اِن یا لاگ آؤٹ نہیں کرتا۔ سیشن کی حالت صرف سرور کے جواب سے طے ہوتی ہے۔

## حدود {#limits}

- Memory ایک ہی صفحے یا پروسیس تک رہتی ہے، اس لیے یہ ٹیبز کے درمیان پیغام کا راستہ نہیں ہے۔
- سبسکرپشن جس نے بنائی ہو، اس کے ہٹنے پر سبسکرپشن بند کرنا ضروری ہے۔
- ایک ہی ویلیو بدلنے والے کئی ٹیبز میں پھر بھی ٹکراؤ ہو سکتا ہے۔ ترتیب اور یکتائی اہم ہوں تو کام سرور پر کریں یا آپس میں طے شدہ کوئی اور طریقہ رکھیں۔
- `StorageOptions` میں ہر کال کا `syncEnabled` سوئچ نہیں ہے۔ سنک انسٹنس پر کنفیگر کریں اور اڈاپٹرز سوچ کر چنیں۔

کنفیگریشن کی تفصیل [سنک کے حوالے](../api/features/sync.md) میں دیکھیں۔
