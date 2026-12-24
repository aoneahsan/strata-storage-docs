---
title: "خدمة تخزين في Angular"
topics: [examples, angular]
description: "تغليف مثيل واحد من Strata Storage في خدمة Angular تحفظ مسودات صغيرة في localStorage، مع الاشتراكات وأحداث التغيير وحدودها."
---

# خدمة تخزين في Angular

يمكن لخدمة Angular أن تملك مثيل Strata واحدًا وتتيح العمليات التي تحتاجها المكونات. يحفظ هذا المثال مسودات صغيرة في `localStorage` بالمتصفح، ومحوّله يرسل أحداث التغيير. ولا ينفذ المثال مصادقة ولا قاعدة بيانات مشتركة على خادم.

- [خدمة المسودات](#service)
- [الاشتراكات والحدود](#subscriptions)

<a id="service"></a>
## 🧩 خدمة المسودات {#service}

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

تُحقن `DraftStorageService` في مكوّن، وتُستدعى دوالها غير المتزامنة، وتُعرض حالة انتظار أو فشل حول عمليات الكتابة. تعيد `load()` القيمة `null` لمسودة غير موجودة. ولا تستخدم الخدمة إلا الدوال العامة؛ ولا تصل أبدًا إلى حقل `.storage` خاص من فئة أخرى.

<a id="subscriptions"></a>
## 🔄 الاشتراكات والحدود {#subscriptions}

تعيد `subscribe()` دالة لإلغاء الاشتراك. والمكوّن الذي يسجل دالة استدعاء ينبغي أن يستدعيها عند إزالته. يرسل محوّل `localStorage` الكتابات المحلية وأحداث التخزين القادمة من علامات التبويب الأخرى. ولا يعلن محوّل `indexedDB` مراقبة التغييرات، فلا يصح نقل هذا الاشتراك إلى IndexedDB وافتراض أنه سيعمل.

تمسح `query()` القيم المحلية بعد فك ترميزها. ينبغي تخصيص namespace للمسودات وحدها، أو إضافة حقل إلى القيمة لتمييز السجلات. ولمجموعات البيانات الكبيرة، يُترك الاستعلام والتجميع للخادم.
