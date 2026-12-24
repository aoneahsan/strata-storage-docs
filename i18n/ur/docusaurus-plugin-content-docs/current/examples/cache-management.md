---
description: "Strata Storage سے JSON ڈیٹا کیش کریں اور پرانے اندراج TTL سے ہٹنے دیں: read-through کیش، ایک طرح کی کیز کو باطل کرنا، اور ناپنا کہ کیش کا فائدہ ہے یا نہیں۔"
---

# کیش سنبھالنے کی مثالیں

کیش تبھی کام کی ہے جب کیش میں ویلیو نہ ملنے پر ڈیٹا دوبارہ لایا جا سکے۔ یہ مثالیں JSON ڈیٹا براؤزر کے اڈاپٹر میں کیش کرتی ہیں اور پرانے اندراج TTL سے ہٹتے ہیں۔ Strata کا Cache اڈاپٹر JSON میں بدلا جا سکنے والا کی/ویلیو ڈیٹا رکھتا ہے؛ یہ براؤزر کی `Request`/`Response` کیش نہیں ہے۔

## read-through کیش {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

اینڈ پوائنٹ اور جواب کی شکل آپ کی ایپ کے اپنے ہیں۔ سرور کے جواب پر بھروسا کرنے سے پہلے اسے جانچیں، اور نیٹ ورک سے پڑھنا یا مقامی لکھائی ناکام ہو تو ایرر دکھائیں۔ کیش کی ہوئی پروفائل TTL ختم ہونے تک پرانی ہو سکتی ہے؛ TTL اپنے ڈیٹا کے حساب سے چنیں۔

## ایک طرح کی کیز کو باطل کرنا {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()`، `prefix`، `pattern` اور `olderThan` جیسے فلٹرز لیتا ہے۔ یہ `filter` نام کا کال بیک نہیں لیتا۔ پہلے کیز دیکھنی ہوں تو `storage.keys(/^profile:/, { storage: 'indexedDB' })` استعمال کریں۔

## اپنی کیش ناپیں {#measure-your-cache}

`query()` کے نتیجے میں `{ key, value }` ہوتا ہے، TTL کا میٹا ڈیٹا نہیں۔ یہ نہیں بتا سکتا کہ کتنے محفوظ اندراج کی میعاد ختم ہو چکی ہے۔ یہ عدد آپ کے لیے اہم ہو تو ملنے اور نہ ملنے کی گنتی اپنی ایپ میں رکھیں۔ بائٹس کے اندازے کے لیے `storage.size(true)` ہر اڈاپٹر کا کل بتاتا ہے؛ کوئی مقررہ گنجائش یا وقت فرض کرنے کے بجائے اس کا نتیجہ اسی اڈاپٹر اور رن ٹائم پر آزمائیں جو آپ ریلیز کرتے ہیں۔

service worker میں HTTP `Response` آبجیکٹس کیش کرنے ہوں تو براؤزر کا Cache API براہِ راست استعمال کریں۔ Strata کے Cache اڈاپٹر کو ابھی `window` چاہیے اور یہ service worker کے اسکوپ میں نہیں چلتا۔
