---
description: "أمثلة الضغط في Strata Storage: تفعيل ترميز LZ المرفق على المثيل، والضغط تلقائيًا فوق عتبة أو لكل استدعاء، ومعرفة ما يوفره."
---

# أمثلة الضغط

يعمل ترميز LZ المرفق مع Strata عندما يكون لدى المثيل `compression.enabled: true`. ولا يهيئ الخيار `compress: true` الضاغط على مثيل غير مضبوط له.

## ضغط أساسي {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

يستخدم الضغط وفك الضغط الواجهة غير المتزامنة.

## ضغط تلقائي {#automatic-compression}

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

تحدد العتبة المضبوطة هل البيانات كبيرة بما يكفي لضغطها. وقد لا يقلل الضغط حجم كل قيمة.

## ضغط انتقائي {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

للجمع بين الضغط والتشفير، تُفعَّل الميزتان على المثيل وتُوفَّر كلمة مرور للتشفير. يضغط Strata قبل التشفير:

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

## إحصاءات الضغط {#compression-stats}

تعيد `CompressionManager.compress()` ناتج ضغط القيمة الممررة إليها؛ ولا تعطي مجموع البايتات الموفّرة على مستوى قاعدة البيانات. وإذا احتاج التطبيق إلى مقارنة الأحجام، ينبغي قياس مدخل ممثل والمحتوى المخزّن فعلًا.

## ضغط مشروط {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## ضغط جماعي {#bulk-compression}

تغيّر إعادة كتابة كل المفاتيح الموجودة صورتها المخزّنة وبيانات مدة الصلاحية. لا ينبغي ترحيل إلا مجموعة مفاتيح معروفة ومحدودة، وبعد اختبار قراءة ثم كتابة ثم قراءة وأي متطلبات TTL.

## انظر أيضًا {#see-also}

- [دليل الضغط](../guides/features/compression.md)
- [الإعدادات](./configuration.md)
