---
description: "Strata Storage کی کمپریشن کی مثالیں: انسٹنس پر ساتھ آنے والا LZ کوڈیک آن کریں، حد سے اوپر خود بخود یا ہر کال پر کمپریس کریں، اور دیکھیں کتنی بچت ہوئی۔"
---

# کمپریشن کی مثالیں

Strata کا ساتھ آنے والا LZ کوڈیک تب چلتا ہے جب انسٹنس پر `compression.enabled: true` ہو۔ جس انسٹنس پر یہ کنفیگر نہ ہو، وہاں `compress: true` دینے سے کمپریسر شروع نہیں ہوتا۔

## بنیادی کمپریشن {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

کمپریس اور ڈی کمپریس کے لیے اے سنکرونس API استعمال ہوتا ہے۔

## خودکار کمپریشن {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

ڈیٹا کمپریس کرنے کے لیے کافی بڑا ہے یا نہیں، یہ کنفیگر کی ہوئی حد سے طے ہوتا ہے۔ ضروری نہیں کہ ہر ویلیو کا سائز کمپریشن سے گھٹے۔

## چن کر کمپریس کرنا {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

کمپریشن اور انکرپشن ایک ساتھ چاہییں تو دونوں خصوصیات انسٹنس پر آن کریں اور انکرپشن کا پاس ورڈ دیں۔ Strata پہلے کمپریس کرتا ہے، پھر انکرپٹ:

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## کمپریشن کے اعداد {#compression-stats}

`CompressionManager.compress()` اسی ویلیو کا کمپریشن نتیجہ لوٹاتا ہے جو آپ اسے دیں؛ پورے ڈیٹابیس میں کتنے بائٹس بچے، یہ نہیں بتاتا۔ ایپ کو سائز کا موازنہ چاہیے تو اصل جیسا ڈیٹا اور واقعی محفوظ ہونے والا ڈیٹا، دونوں ناپیں۔

## شرط کے ساتھ کمپریشن {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## اکٹھا کمپریشن {#bulk-compression}

تمام موجودہ کیز دوبارہ لکھنے سے ان کی محفوظ شکل اور میعاد کا میٹا ڈیٹا بدل جاتا ہے۔ پہلے پڑھ کر، لکھ کر، پھر پڑھ کر جانچیں اور TTL کی ضرورت دیکھیں، اس کے بعد ہی محدود اور معلوم کیز کو منتقل کریں۔

## یہ بھی دیکھیں {#see-also}

- [کمپریشن گائیڈ](../guides/features/compression.md)
- [کنفیگریشن](./configuration.md)
