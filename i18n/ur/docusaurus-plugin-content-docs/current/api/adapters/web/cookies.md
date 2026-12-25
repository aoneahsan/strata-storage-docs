---
description: "Strata Storage کے cookies اڈاپٹر سے چھوٹی، غیر حساس ویلیوز براؤزر cookies میں رکھیں، اور جانیں کہ cookies کم ڈیٹا ہی کے لیے کیوں مناسب ہیں: وہ ہر ریکویسٹ کے ساتھ جاتی ہیں۔"
---

# Cookie اڈاپٹر

چھوٹی، غیر حساس ویلیوز براؤزر cookies میں رکھیں۔

:::info مشترکہ اسٹوریج
یہ اڈاپٹر ڈیفالٹ طور پر cookie کے نام میں `strata_` کا سابقہ لگاتا ہے۔ یہ صرف انہی ویلیوز کی فہرست بناتا اور انہیں مٹاتا ہے جو Strata کے اسٹوریج ریپر میں لکھی گئی ہوں۔ [کیز کس کی ہیں](../../../configuration.md#key-ownership) دیکھیں۔
:::

## سیٹ اپ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` میں `secure` اور `sameSite` ‏(`'strict'`، `'lax'` یا `'none'`) دیے جا سکتے ہیں۔ یہ انسٹنس کی سیٹنگز ہیں، `set()` یا `get()` کو دیے جانے والے آپشنز نہیں۔ cookie کے سائز کی حد براؤزر طے کرتا ہے؛ یہ اڈاپٹر ہر cookie کے لیے 4 KB کی حد بتاتا ہے۔

ڈومین یا پاتھ سیٹ کرنا ہو تو `CookieAdapter` خود بنا کر رجسٹر کریں:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

JavaScript سے لکھی cookies‏ `HttpOnly` نہیں ہو سکتیں، اس لیے سیشن کے راز اس اڈاپٹر میں نہ رکھیں۔ سرور کو `HttpOnly` سیشن cookie چاہیے تو `Set-Cookie` ہیڈر اسے خود بھیجنا ہوگا۔

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز](../README.md)
- [کنفیگریشن](../../../configuration.md)
- [صارف کی تصدیق کی مثال](../../../examples/user-auth.md)
