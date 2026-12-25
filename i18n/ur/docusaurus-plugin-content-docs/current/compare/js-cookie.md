---
title: "js-cookie سے Strata Storage پر منتقلی"
sidebar_label: "js-cookie سے"
description: "js-cookie کے ریڈ اور رائٹ کی جگہ Strata Storage کا cookie اڈاپٹر لائیں، attributes ملائیں، اور جانیں کہ سرور والی cookies کو js-cookie پر کیوں رہنا چاہیے۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# js-cookie سے منتقلی

کچھ بدلنے سے پہلے یہ پڑھیں: Strata کا cookie اڈاپٹر آپ کی سادہ ویلیو نہیں، بلکہ `strata_` سابقے کے ساتھ JSON کا ریپر رکھتا ہے۔ `theme=dark` پڑھنے والے سرور یا کسی اور اسکرپٹ کو وہ نہیں ملے گا۔ جن cookies کو کوئی اور بھی پڑھتا ہے، وہ js-cookie پر ہی رہیں۔ صرف وہی منتقل کریں جنہیں اکیلا آپ کا کلائنٹ کوڈ پڑھتا ہے۔

## js-cookie کی ہر کال، اور Strata میں اس کی شکل {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`، انسٹنس پر ایک بار سیٹ ہوتا ہے |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([cookie اڈاپٹر](../api/adapters/web/cookies.md)) |

js-cookie کا `expires` دن گنتا ہے؛ `ttl` ملی سیکنڈ۔ `secure` اور `sameSite` یہاں ہر کال کے آپشنز نہیں ہیں۔

## نام دے کر cookies منتقل کریں {#move-named-cookies}

`Cookies.get()` صفحے کو نظر آنے والی ہر cookie لوٹاتا ہے، وہ بھی جو آپ کی نہیں، اس لیے اپنی cookies کے نام لکھیں۔

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

js-cookie یہ نہیں بتاتا کہ cookie کی میعاد کب ختم ہوگی، اس لیے کاپی میں میعاد خود چننی پڑتی ہے۔ پرانی cookie کو اسی چکر میں ہٹا دیں تو لوپ کو دوبارہ چلانا محفوظ رہتا ہے۔ لکھتے وقت `path` یا `domain` دیا تھا تو `Cookies.remove` کو بھی وہی دیں، ورنہ پرانی cookie باقی رہ جائے گی۔

اڈاپٹر ہر cookie کے لیے 4 KB کی حد بتاتا ہے، اور کچھ جگہ ریپر لیتا ہے، اس لیے اپنی سب سے لمبی ویلیو آزما لیں۔ JavaScript ان دونوں لائبریریوں میں سے کسی سے بھی `HttpOnly` cookies نہیں لکھ سکتا، اور سیشن کے راز ان میں نہیں رکھنے چاہییں۔

## js-cookie کے بارے میں لکھا کیا ہے {#js-cookie-on-paper}

24 دسمبر 2026 کو دیکھا گیا۔ js-cookie کی README صرف cookies کے بارے میں ہے، اس لیے localStorage،‏ IndexedDB،‏ sessionStorage،‏ URL، نیٹو اسٹورز یا ویب اور نیٹو کے ایک ہی API پر کچھ نہیں کہتی۔ ہم نے ان سطروں میں “درج نہیں” بھرنے کے بجائے انہیں ہٹا دیا ہے۔ [js-cookie کو خود دیکھیں](https://github.com/js-cookie/js-cookie)، یا دونوں کو [آمنے سامنے موازنے کے صفحے](https://stratastorage.aoneahsan.com/compare/js-cookie) پر دیکھیں۔

| اسٹور یا صلاحیت | js-cookie | Strata Storage |
|---|---|---|
| Cookies | ہاں ([ذریعہ](https://github.com/js-cookie/js-cookie/blob/main/README.md)، 24 دسمبر 2026) | ہاں |
| کوئی رن ٹائم ڈیپنڈنسی نہیں | ہاں ([ذریعہ](https://registry.npmjs.org/js-cookie/latest)، 24 دسمبر 2026) | ہاں |

| پیکیج کی معلومات | js-cookie | Strata Storage |
|---|---|---|
| لائسنس | MIT ([ذریعہ](https://registry.npmjs.org/js-cookie/latest)) | MIT ([ذریعہ](https://registry.npmjs.org/strata-storage/latest)) |
| npm ورژن | 3.0.8 | 5.0.1 |
| بنڈل کا سائز | gzip کے بعد 876 بائٹس، minify کے بعد 1,639، ورژن 3.0.8، 24 دسمبر 2026 | gzip کے بعد 23,285 بائٹس، minify کے بعد 83,954، ورژن 5.0.1، 25 دسمبر 2026 |
| ہفتہ وار ڈاؤن لوڈز | 48,285,252، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220، 16 دسمبر 2026 سے 22 دسمبر 2026 تک ([ذریعہ](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

دونوں سائز ہم نے خود 24 دسمبر 2026 کو ناپے: esbuild 0.28.2، پوری main انٹری، minify کی ہوئی، peer ڈیپنڈنسیز کے بغیر، پھر gzip۔
