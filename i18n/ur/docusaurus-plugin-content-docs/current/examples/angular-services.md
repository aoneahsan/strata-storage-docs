---
title: "Angular اسٹوریج سروس"
topics: [examples, angular]
description: "ایک Strata Storage انسٹنس کو Angular سروس میں رکھیں جو چھوٹے ڈرافٹ localStorage میں محفوظ کرتی ہے؛ سبسکرپشنز، تبدیلی کے ایونٹس اور ان کی حدود کے ساتھ۔"
---

# Angular اسٹوریج سروس

ایک Angular سروس ایک Strata انسٹنس سنبھال سکتی ہے اور وہ کام دے سکتی ہے جو آپ کے کمپونینٹس کو چاہییں۔ یہ مثال چھوٹے ڈرافٹ براؤزر کے `localStorage` میں رکھتی ہے، جس کا اڈاپٹر تبدیلی کے ایونٹس بھیجتا ہے۔ اس میں لاگ اِن یا سرور کا مشترکہ ڈیٹابیس شامل نہیں ہے۔

- [ڈرافٹ سروس](#service)
- [سبسکرپشنز اور حدود](#subscriptions)

<a id="service"></a>
## 🧩 ڈرافٹ سروس {#service}

```typescript
import { Injectable } from '@angular/core';
import { defineStorage, type StorageChange } from 'strata-storage';

type Draft = {
  title: string;
  status: 'open' | 'closed';
};

@Injectable({ providedIn: 'root' })
export class DraftStorageService {
  private readonly storage = defineStorage({
    namespace: 'angular-drafts',
    defaultStorages: ['localStorage'],
  });

  async save(id: string, draft: Draft): Promise<void> {
    await this.storage.set(`draft:${id}`, draft, { storage: 'localStorage' });
  }

  async load(id: string): Promise<Draft | null> {
    return this.storage.get<Draft>(`draft:${id}`, { storage: 'localStorage' });
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove(`draft:${id}`, { storage: 'localStorage' });
  }

  async listOpen(): Promise<Array<{ key: string; value: Draft }>> {
    return this.storage.query<Draft>({ status: 'open' }, {
      storage: 'localStorage',
    });
  }

  subscribe(onChange: (change: StorageChange) => void): () => void {
    return this.storage.subscribe(change => {
      if (change.key.startsWith('draft:')) onChange(change);
    }, { storage: 'localStorage' });
  }
}
```

`DraftStorageService` کو کمپونینٹ میں inject کریں، اس کے اے سنکرونس میتھڈز کال کریں اور لکھتے وقت انتظار یا ناکامی کی حالت دکھائیں۔ ڈرافٹ نہ ہو تو `load()`، `null` لوٹاتا ہے۔ سروس صرف عوامی میتھڈز استعمال کرتی ہے؛ کسی دوسری کلاس کے نجی `.storage` فیلڈ کو کبھی نہیں چھوتی۔

<a id="subscriptions"></a>
## 🔄 سبسکرپشنز اور حدود {#subscriptions}

`subscribe()` سبسکرپشن بند کرنے کا فنکشن لوٹاتا ہے۔ جو کمپونینٹ کال بیک رجسٹر کرے، وہ ختم ہوتے وقت اسے کال کرے۔ `localStorage` اڈاپٹر مقامی لکھائی اور دوسرے ٹیبز سے آئے براؤزر کے storage ایونٹس کی خبر دیتا ہے۔ `indexedDB` اڈاپٹر تبدیلی پر نظر رکھنے کی صلاحیت نہیں بتاتا، اس لیے یہ سبسکرپشن IndexedDB پر لے جا کر یہ نہ سمجھیں کہ وہ چلے گی۔

`query()` ڈی کوڈ کی ہوئی مقامی ویلیوز کو ایک ایک کر کے دیکھتا ہے۔ namespace صرف ڈرافٹس کے لیے رکھیں، یا ریکارڈز میں فرق کرنے کے لیے ویلیو میں ایک فیلڈ شامل کریں۔ ڈیٹا بہت ہو تو کوئری اور حساب سرور پر کروائیں۔
