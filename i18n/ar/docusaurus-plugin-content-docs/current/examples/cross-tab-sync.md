---
description: "إبقاء عرض السمة محدّثًا بين علامات التبويب بأحداث التغيير في Strata Storage. الإشعار لا يجعل الكتابة ذرية ولا يزامن جلسة تسجيل الدخول."
---

# أمثلة التغيير بين علامات التبويب

يستطيع Strata إشعار علامة تبويب أخرى بتغيير في محوّل مشترك مدعوم. يساعد الإشعار في تحديث العرض؛ ولا يجعل عمليتي كتابة متزامنتين ذريتين، ولا يزامن جلسة مصادقة.

## إبقاء عرض السمة محدّثًا {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

علامة التبويب التي تتلقى حدثًا بعيدًا تعيد قراءة القيمة؛ فالحدث نفسه ليس سجلًا دائمًا. ينبغي الاختبار بعلامتي تبويب حقيقيتين وإعادة تحميل في المتصفح المستهدف.

## حدود المصادقة {#authentication-boundary}

تبقى بيانات الاعتماد وصلاحية الجلسة لدى الخادم أو موفر الهوية. لا ينبغي وضع رمز مصادقة في `localStorage` ولا بثه عبر Strata. وإذا كانت هناك جلسة يملكها الخادم، فيمكن نشر تلميح غير سري وإعادة سؤال الخادم في علامات التبويب الأخرى:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

لا يسجّل التلميح دخول علامة تبويب ولا خروجها. رد الخادم وحده يحدد حالة الجلسة.

## القيود {#limits}

- الذاكرة محلية لصفحة أو عملية واحدة، فليست وسيلة نقل بين علامات التبويب.
- يجب إلغاء الاشتراك عند إزالة مالكه.
- لا تزال عدة علامات تبويب تغيّر قيمة واحدة قادرة على التسابق. تُستخدم عملية على الخادم أو بروتوكول تنسيق آخر عندما يهم الترتيب والتفرد.
- لا يوجد في `StorageOptions` مفتاح تشغيل `syncEnabled` لكل استدعاء. تُضبط المزامنة على المثيل وتُختار المحوّلات عن قصد.

كل الإعدادات المتاحة في [مرجع المزامنة](../api/features/sync.md).
