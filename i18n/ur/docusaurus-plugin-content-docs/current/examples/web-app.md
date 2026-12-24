---
description: "ویب ایپس میں Strata Storage: ایک صفحے کی ایپ، PWA، پہلے آف لائن چلنے والی ایپ، کئی صفحوں کی سائٹ، دکان اور ڈیش بورڈ؛ لاگ اِن اور ادائیگی سرور کے پاس۔"
---

# ویب ایپ کی مثالیں

یہ مثالیں کلائنٹ کی طرف کی کی/ویلیو حالت کے لیے Strata Storage استعمال کرتی ہیں۔ لاگ اِن، ادائیگی اور مشترکہ ریکارڈز اب بھی سرور کے پاس ہیں۔

## ایک صفحے کی ایپ (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

رسائی کے فیصلے سرور پر رکھیں۔ مقامی طور پر محفوظ ویلیو سے یہ ثابت نہیں ہوتا کہ صارف سائن اِن ہے۔

## پروگریسو ویب ایپ (PWA) {#progressive-web-app-pwa}

Strata کے موجودہ Cache اڈاپٹر کو براؤزر کی `window` چاہیے، اس لیے یہ service worker کے اندر دستیاب نہیں ہے۔ ریکویسٹ/جواب کی کیش کے لیے worker میں براؤزر کا Cache API براہِ راست استعمال کریں، اور ایپ کے ڈیٹا کے لیے صفحے میں Strata۔

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## پہلے آف لائن چلنے والی ایپ {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

یہ کیش سے پڑھنا ہے۔ آف لائن لکھائی کے لیے ایپ کی اپنی قطار، نہ بدلنے والی آپریشن IDs اور ایسا سرور چاہیے جو دہرائی سنبھالے؛ صرف ڈرافٹ کیش کرنے سے وہ بعد میں سنک نہیں ہوتا۔

## کئی صفحوں کی ایپ {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

ایک ہی اوریجن کے صفحات اسی namespace سے ترجیح پڑھ سکتے ہیں۔ مشترکہ ویب اسٹوریج میں اصل کی پر `strata:` کا سابقہ ڈیفالٹ طور پر لگتا ہے۔

## آن لائن دکان کی مثال {#e-commerce-example}

خریدار کے سائن اِن کرنے یا ادائیگی کی طرف جانے تک ٹوکری کا ڈرافٹ مقامی رہ سکتا ہے:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

قیمت، اسٹاک، رعایت اور ادائیگی کی حالت سرور کو دوبارہ حساب کرنی ہوگی۔ مقامی ٹوکری کے کل کو کبھی وصول کی جانے والی رقم نہ مانیں۔

## ڈیش بورڈ ایپ {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` انسٹنس کی کنفیگریشن ہے، کسی ایک `set()` کال کا آپشن نہیں۔ صارفین کے درمیان مشترک ڈیش بورڈ ڈیٹا کا اصل ذریعہ سرور ہی رہتا ہے۔

## کارکردگی بہتر کرنا {#performance-optimization}

Strata میں ڈیٹا رکھیں، چلنے والا JavaScript نہیں۔ ماڈیولز براؤزر کے عام import راستے سے لوڈ کریں، اور کام آئے تو صرف ایسے نتائج کیش کریں جو سیریلائز ہو سکیں:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## یہ بھی دیکھیں {#see-also}

- [Capacitor کی مثال](./capacitor-app.md)
- [ویب پلیٹ فارم گائیڈ](../guides/platforms/web.md)
- [سیشن کی حالت کے طریقے](../guides/patterns/sessions.md)
