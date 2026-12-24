---
description: "Strata Storage في تطبيقات الويب: تطبيق صفحة واحدة، وPWA، وتطبيق دون اتصال، وموقع متعدد الصفحات، ومتجر، ولوحة معلومات، والمصادقة والدفع على الخادم."
---

# أمثلة تطبيقات الويب

تستخدم هذه الأمثلة Strata Storage لحالة مفتاح/قيمة لدى العميل. ويبقى الخادم مالك المصادقة والمدفوعات والسجلات المشتركة.

## تطبيق صفحة واحدة (SPA) {#single-page-application-spa}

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

تبقى قرارات الوصول على الخادم. فالقيمة المخزّنة محليًا لا تثبت أن المستخدم سجّل الدخول.

## تطبيق ويب تقدمي (PWA) {#progressive-web-app-pwa}

يتطلب محوّل Cache الحالي في Strata وجود `window` في المتصفح، فهو غير متاح داخل service worker. تُستخدم Cache API في المتصفح مباشرة داخل العامل لتخزين الطلبات والردود مؤقتًا، ويُستخدم Strata في الصفحة لبيانات التطبيق.

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## تطبيق يعمل دون اتصال أولًا {#offline-first-app}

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

هذه قراءة من ذاكرة مؤقتة. أما الكتابة دون اتصال فتحتاج إلى صندوق صادر يملكه التطبيق ومعرّفات عمليات ثابتة وخادم لا يضره التكرار؛ وتخزين مسودة مؤقتًا لا يزامنها وحده لاحقًا.

## تطبيق متعدد الصفحات {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

تستطيع الصفحات على الأصل نفسه قراءة التفضيل عبر namespace نفسه. وتُطبَّق البادئة الفعلية `strata:` افتراضيًا على مناطق تخزين الويب المشتركة.

## مثال متجر إلكتروني {#e-commerce-example}

يمكن أن تبقى مسودة العربة محلية حتى يسجّل المتسوق دخوله أو يتابع إلى الدفع:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

يجب أن يعيد الخادم حساب السعر والمخزون والخصومات وحالة الدفع. ولا يصح أبدًا اعتماد مجموع العربة المحلي مبلغًا للتحصيل.

## تطبيق لوحة معلومات {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` من إعدادات المثيل، لا خيار في استدعاء `set()` منفرد. ويبقى الخادم مصدر الحقيقة لبيانات لوحة المعلومات المشتركة بين المستخدمين.

## تحسين الأداء {#performance-optimization}

يُستخدم Strata للبيانات، لا لشيفرة JavaScript قابلة للتنفيذ. تُحمَّل الوحدات عبر مسار الاستيراد المعتاد في المتصفح، ولا تُخزَّن مؤقتًا إلا النتائج القابلة للتحويل إلى نص عندما يفيد ذلك:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## انظر أيضًا {#see-also}

- [مثال Capacitor](./capacitor-app.md)
- [دليل منصة الويب](../guides/platforms/web.md)
- [أنماط حالة الجلسة](../guides/patterns/sessions.md)
