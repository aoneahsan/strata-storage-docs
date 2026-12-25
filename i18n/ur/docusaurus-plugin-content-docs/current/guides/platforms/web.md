---
description: "براؤزر میں Strata Storage: تیار انسٹنس سے آغاز کریں، ٹیبز میں ہونے والی تبدیلیاں دیکھیں، service workers کے ساتھ کام کریں، اور کوٹہ اور ڈیٹا کا برقرار رہنا سنبھالیں۔"
---

# ویب پلیٹ فارم گائیڈ

Strata Storage کے براؤزر اڈاپٹرز براؤزر کی کئی اسٹوریجز پر ایک ہی کی/ویلیو API دیتے ہیں۔ ڈیٹا کتنا برقرار رہے گا، کتنی جگہ ملے گی اور کہاں دستیاب ہوگا، یہ پھر بھی چنے ہوئے اڈاپٹر سے طے ہوتا ہے۔

## براؤزر کے لیے تیار انسٹنس سے آغاز {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()`، memory،‏ localStorage،‏ sessionStorage،‏ IndexedDB،‏ cookies اور Cache اڈاپٹر رجسٹر کرتا ہے۔ یہ پہلے استعمال پر شروع ہوتا ہے۔ `storage` کا آپشن نہ دیا جائے تو Strata آپ کے `defaultStorages` کو ترتیب سے آزماتا ہے اور پہلا دستیاب، رجسٹر شدہ اڈاپٹر استعمال کرتا ہے؛ یہ رفتار ناپ کر سب سے تیز اسٹوریج نہیں چنتا۔

اسٹوریج خود چننی ہو تو:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

ویب اسٹوریج کی دستیابی اور کوٹہ براؤزر، اسٹوریج کی سیٹنگز، براؤزنگ موڈ اور ڈیوائس پر منحصر ہیں۔ ہر مطلوبہ براؤزر میں جانچیں، اور ری لوڈ کے بعد واپس پڑھ کر بھی دیکھیں۔ ہر اڈاپٹر کیا رکھتا ہے، یہ [اڈاپٹرز کے نقشے](../../api/adapters/README.md) میں ہے۔

## ٹیبز کے درمیان تبدیلیاں {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

ٹیبز کے درمیان اطلاع سے لکھائی تمام ٹیبز میں ایک ساتھ مکمل ہونے والا کام نہیں بنتی۔ جو کام دو بار نہیں ہونے چاہییں، ان کے لیے سرور یا آپس میں طے شدہ کوئی طریقہ رکھیں۔

## Service workers {#service-workers}

Strata کے Cache اڈاپٹر کو `window` چاہیے اور یہ براؤزر کے صفحات میں JSON میں بدلے جا سکنے والے کی/ویلیو ڈیٹا کے لیے ہے۔ یہ service worker کے اندر براؤزر کی ریکویسٹ/جواب والی کیش کا انٹرفیس نہیں ہے۔ وہاں app shell یا HTTP جوابات کے لیے براؤزر کا Cache API استعمال کریں:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

کیش کا ورژن اور اسے اپ ڈیٹ کرنے کا اصول اپنی ایپ کے لیے خود چنیں۔ یہ نمونہ صرف انسٹال ہونا دکھاتا ہے؛ اس میں نہ آف لائن متبادل ہے، نہ اپ ڈیٹ کا طریقہ۔

## کوٹہ اور مستقل اسٹوریج {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` براؤزر سے اجازت کی درخواست ہے، اس بات کی ضمانت نہیں کہ IndexedDB یا Cache کا ڈیٹا صارف کے ہر عمل کے بعد بچا رہے گا۔ لکھائی کی ناکامی سنبھالیں اور اہم ڈیٹا کے لیے ریکوری کا راستہ رکھیں۔

ایپ کی بھیجی جانے والی لکھائیوں کی قطار کے لیے [آف لائن سپورٹ کی مثال](../../examples/offline-support.md) دیکھیں۔ دہرائے گئے کام سرور کو چھانٹنے ہوں گے۔
