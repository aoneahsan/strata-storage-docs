---
title: "المزامنة بين علامات التبويب"
topics: [sync, web]
description: "إشعار علامات التبويب الأخرى عند تغيّر قيمة في Strata Storage: ‏BroadcastChannel أولًا، وحدث storage بديلًا احتياطيًا لـ localStorage، والإعدادات والحدود."
---

# دليل المزامنة بين علامات التبويب

يستطيع Strata Storage إشعار علامة تبويب أخرى عند تغيّر قيمة. و`BroadcastChannel` هو المسار الأساسي. أما حدث `storage` في المتصفح فبديل احتياطي لـ `localStorage`؛ ولا ينتقل `sessionStorage` بين علامات التبويب عبر هذا الحدث.

## البدء السريع {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

ينبغي أن تقرأ علامة التبويب المتلقية المفتاح من جديد عند وصول إشعار بعيد. فالإشعار ليس دمجًا ذريًا لعمليتي كتابة متزامنتين.

## الإعدادات {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

يقبل `sync` ‏`enabled` و`storages` و`conflictResolution` ‏(`'latest'` أو `'merge'` أو دالة). ولا يوجد خيار `syncEnabled` لكل استدعاء ولا `onLog` على المستوى الأعلى. وإذا وجب أن يبقى مفتاح محليًا، يوضع في نوع تخزين خارج قائمة المزامنة المضبوطة أو يُستخدم مثيل منفصل.

## القيود {#limits}

- يخص `sessionStorage` علامة تبويب واحدة؛ فلا يصلح بديلًا احتياطيًا بين علامات التبويب.
- يصدر حدث التخزين على `localStorage` عن الكتابة في علامة تبويب أخرى، لا في العلامة الحالية.
- يحتاج سلوك التخزين الأصلي على iOS وAndroid إلى التحقق على الجهاز؛ ولا يثبت دليل المتصفح هذا وجود مزامنة بين الأجهزة.

## انظر أيضًا {#see-also}

- [مرجع واجهة المزامنة](../../api/features/sync.md)
- [دليل منصة الويب](../platforms/web.md)
- [عربة تسوق محلية](../../examples/shopping-cart.md)
- [أمثلة خطافات React](../../examples/react-hooks.md)
