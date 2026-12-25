---
title: "ٹیبز کے درمیان سنک"
topics: [sync, web]
description: "Strata Storage کی ویلیو بدلنے پر دوسرے ٹیبز کو خبر دیں: پہلے BroadcastChannel،‏ localStorage کے لیے متبادل کے طور پر storage ایونٹ، کنفیگریشن اور حدود۔"
---

# ٹیبز کے درمیان سنک کی گائیڈ

ویلیو بدلنے پر Strata Storage دوسرے براؤزر ٹیب کو خبر دے سکتا ہے۔ اصل راستہ `BroadcastChannel` ہے۔ براؤزر کا `storage` ایونٹ `localStorage` کے لیے متبادل ہے؛ `sessionStorage` اس ایونٹ سے دوسرے ٹیبز تک نہیں پہنچتا۔

## فوری آغاز {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

جس ٹیب کو دوسرے ٹیب کی اطلاع ملے، اسے کی دوبارہ پڑھنی چاہیے۔ اطلاع ایک ہی وقت کی دو لکھائیوں کو ملا کر ایک نہیں کرتی۔

## کنفیگریشن {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync`، `enabled`، `storages` اور `conflictResolution` لیتا ہے (`'latest'`، `'merge'` یا کال بیک)۔ نہ ہر کال کا `syncEnabled` آپشن ہے، نہ اوپری سطح پر `onLog` ہک۔ کسی کی کو مقامی ہی رہنا ہو تو اسے ایسی اسٹوریج میں رکھیں جو سنک کی کنفیگر کی ہوئی فہرست میں نہ ہو، یا الگ انسٹنس استعمال کریں۔

## حدود {#limits}

- `sessionStorage` ایک ٹیب تک رہتا ہے؛ اسے ٹیبز کے درمیان متبادل کے طور پر استعمال نہ کریں۔
- `localStorage` پر storage ایونٹ دوسرے ٹیب کی لکھائی سے آتا ہے، موجودہ ٹیب کی لکھائی سے نہیں۔
- iOS اور Android پر نیٹو اسٹوریج کا رویہ ڈیوائس پر جانچنا ضروری ہے؛ براؤزر کی یہ گائیڈ ڈیوائسز کے درمیان سنک ثابت نہیں کرتی۔

## یہ بھی دیکھیں {#see-also}

- [سنک API کا حوالہ](../../api/features/sync.md)
- [ویب پلیٹ فارم گائیڈ](../platforms/web.md)
- [خریداری کی مقامی ٹوکری](../../examples/shopping-cart.md)
- [React Hooks کی مثالیں](../../examples/react-hooks.md)
