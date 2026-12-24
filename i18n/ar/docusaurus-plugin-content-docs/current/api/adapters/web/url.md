---
title: "محوّل URL لحالة الواجهة القابلة للمشاركة"
sidebar_label: "محوّل URL"
description: "حفظ حالة الواجهة القابلة للمشاركة في عنوان الصفحة مع محوّل url في Strata Storage: وضع الاستعلام أو hash، والتفاعل مع التنقل، وخياراته ومتى يناسب."
---
# محوّل URL

يحفظ الحالة في عنوان الصفحة: حالة واجهة يمكن مشاركتها ووضعها في الإشارات المرجعية وتبقى بعد إعادة التحميل.

## نظرة عامة {#overview}

يخزّن محوّل URL ‏(`URLAdapter`، نوع التخزين `'url'`) كل مفتاح كمعامل في العنوان، إما في نص الاستعلام (`?strata.tab=pending`) أو في جزء hash ‏(`#strata.tab=pending`). وهو مخصص لحالة واجهة صغيرة قابلة للتحويل إلى نص ينبغي أن تبقى بعد إعادة التحميل وتنتقل مع التنقل: علامة التبويب النشطة، والمرشحات، وترقيم الصفحات، والعنصر المختار. أُضيف في `2.5.0`.

الوصول إلى العنوان متزامن بطبيعته، فيعمل هذا المحوّل مع [الواجهة المتزامنة](../../core/strata.md#synchronous-api). وهو يستمع أيضًا إلى `popstate` (في وضع الاستعلام) أو `hashchange` (في وضع hash)، فيصل التنقل للخلف والأمام والتعديل اليدوي للعنوان إلى المشتركين كتغييرات `'remote'`.

### القدرات {#capabilities}

| الميزة | الدعم |
|---------|---------|
| الدوام | ❌ لا (يعيش ما دام العنوان) |
| التزامن | ✅ نعم |
| قابلية المراقبة | ✅ نعم (`popstate` / `hashchange`) |
| قابلية البحث | ✅ نعم (عبر مسح المفاتيح) |
| قابلية السرد | ✅ نعم |
| السعة | نحو 2 KB كميزانية عملية للعنوان |
| بين علامات التبويب | ❌ لا |
| مشفّر | ❌ لا |
| دعم المعاملات | ❌ لا |

## الاستخدام {#usage}

لا يدخل محوّل URL ضمن مجموعة الويب الافتراضية، فيُسجَّل صراحةً:

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## الإعدادات {#configuration}

يُضبط المحوّل مباشرة قبل تسجيله. فلا يوجد حقل `url` في `StrataConfig.adapters`.

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### خيارات الضبط {#configuration-options}

| الخيار | النوع | الافتراضي | المعنى |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | تخزين المعاملات في نص الاستعلام أو في جزء hash. |
| `prefix` | `string` | `'strata.'` | بادئة لكل اسم معامل لتجنب التعارض مع معاملات الاستعلام الخاصة بالتطبيق. |
| `history` | `'push'` \| `'replace'` | `'replace'` | إضافة إدخال في سجل المتصفح مع كل كتابة، أو استبدال الإدخال الحالي. |
| `maxLength` | `number` | `2000` | حد تحذير مرن (بالأحرف) للطول الكلي للعنوان. |

## الميزات {#features}

### التفاعل مع التنقل {#reacting-to-navigation}

يرسل المحوّل أحداث تغيير عندما يتغير العنوان من خارج شيفرة التطبيق: التنقل للخلف أو الأمام في المتصفح، أو تعديل شريط العنوان. ويتيح الاشتراك التفاعل مع هذه التغييرات:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### وضع الاستعلام مقابل وضع hash {#query-vs-hash-mode}

وضع الاستعلام (`?strata.tab=...`) يصل إلى الخادم مع كل تنقل، ويناسب الحالة التي يقرؤها SSR. أما وضع hash ‏(`#strata.tab=...`) فيبقي الحالة كلها في جهة العميل؛ إذ لا يُرسل هذا الجزء إلى الخادم أبدًا.

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## حالات الاستخدام {#use-cases}

### 1. مرشحات قوائم قابلة للمشاركة {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. علامة تبويب نشطة تبقى بعد إعادة التحميل {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## القيود {#limitations}

موثّقة بصراحة ليكون اختيار مكان التخزين صحيحًا:

- **حدود الطول.** للعناوين حدود عملية (نحو 2000 حرف في بعض المتصفحات والخوادم). هذا المحوّل لحالة صغيرة وبسيطة وقابلة للتحويل إلى نص، لا لبيانات كبيرة. تُنفَّذ الكتابة التي تتجاوز `maxLength` لكن يُسجَّل تحذير debug يقترح تخزينًا آخر.
- **الظهور للخادم.** في وضع `'query'` تُرسل البيانات إلى الخادم مع كل تنقل، وتظهر في سجلات الخادم والوكيل والمُحيل. لحالة خاصة بالعميل يُستخدم وضع `'hash'`. ولا ينبغي تخزين أسرار في العنوان في أي من الوضعين.
- **المتصفح فقط.** خارج المتصفح (SSR/Node) تعيد `isAvailable()` القيمة `false` ويُتخطى المحوّل.
- **غير دائم.** تعيش الحالة ما دام العنوان. وهو ليس تخزينًا دائمًا؛ يُقرن بـ `localStorage` أو IndexedDB إذا وجب أن تبقى القيمة بعد العنوان.
- **بلا تشفير أو ضغط.** كما في كل أماكن التخزين، يحتاج التشفير والضغط إلى المسار غير المتزامن؛ وفي كل الأحوال لا يُنصح بتخزين قيم كبيرة أو حساسة في محوّل URL.

## انظر أيضًا {#see-also}

- [نظرة عامة على محوّلات التخزين](../README.md)
- [الواجهة المتزامنة](../../core/strata.md#synchronous-api): قراءة العنوان وكتابته دون `await`
- [محوّل LocalStorage](./localstorage.md): تخزين باقٍ في جهة العميل فقط
- [محوّل ملفات تعريف الارتباط](./cookies.md): تخزين صغير يقرؤه الخادم
