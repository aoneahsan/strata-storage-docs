---
title: "TTL گائیڈ"
topics: [ttl, expiry]
description: "Strata Storage کی کیز کو نسبتی TTL، مقررہ تاریخ یا کھسکتی میعاد دیں، کی کی میعاد دیکھیں اور بدلیں، اور صفائی کنفیگر کریں۔"
---

# TTL (میعاد) گائیڈ

`ttl` ملی سیکنڈ میں مدت ہے۔ `expireAt` ایک `Date` ہے یا epoch ملی سیکنڈ میں مقررہ وقت۔ میعاد ختم ہو چکی کی پڑھنے پر `null` ملتا ہے۔

## فوری آغاز {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` ویب اڈاپٹرز رجسٹر کرتا ہے اور پہلے استعمال پر شروع ہوتا ہے۔ Capacitor ایپ میں نیٹو اڈاپٹر چننے سے پہلے `registerCapacitorAdapters(storage)` کال کریں۔

## میعاد کے آپشنز {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` استعمال ہونے پر چیز کی میعاد بڑھاتا ہے۔ `expireAfter` پرانے کوڈ کے لیے رکھا گیا **مقررہ** `expireAt` کا دوسرا نام ہے؛ ابھی سے گنی جانے والی مدت کے لیے `ttl` استعمال کریں۔

## میعاد دیکھنا اور بدلنا {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

جس کی کی میعاد نہ ہو، اس پر `getTTL()`، `null` لوٹاتا ہے۔ `extendTTL()` کے لیے کی کا موجود ہونا ضروری ہے۔ `persist()` اس کی میعاد ہٹا دیتا ہے۔ `getExpiring()` مانگے گئے وقت کے اندر ختم ہونے والی کیز اور ان کی `expiresIn` ویلیوز لوٹاتا ہے۔ `cleanupExpired()` بتاتا ہے کہ کتنی چیزیں ہٹیں۔ عوامی `Strata` انسٹنس پر `setTTL()` نام کا میتھڈ نہیں ہے؛ اس کی ضرورت ہو تو ویلیو نئے `ttl` یا `expireAt` کے ساتھ دوبارہ لکھیں۔

## صفائی کی کنفیگریشن {#cleanup-configuration}

`StrataConfig.ttl`، `defaultTTL`، `cleanupInterval`، `autoCleanup`، `batchSize`، `slidingTTL` اور `onExpire` لیتا ہے۔ صفائی کا ڈیفالٹ وقفہ 60 سیکنڈ ہے؛ `autoCleanup: false` وقفے وقفے کی صفائی بند کر دیتا ہے۔ پڑھتے وقت ویلیو پھر بھی میعاد ختم ہو چکی مانی جا سکتی ہے۔

## یہ بھی دیکھیں {#see-also}

- [TTL API کا حوالہ](../../api/features/ttl.md)
- [کیش کے طریقے](../patterns/caching.md)
