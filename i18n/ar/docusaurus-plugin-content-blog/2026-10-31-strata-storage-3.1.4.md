---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "يضيف Strata Storage 3.1.4 اسمي محوّلي Firebase الاختياريين إلى StorageType، فيجتاز { storage: 'firestore' } و{ storage: 'realtime' } فحص الأنواع بلا تحويل."
---

يصلح الإصدار 3.1.4 أسماء TypeScript لمحوّلي Firebase الاختياريين. فبعد تسجيل محوّل Firestore أو Realtime Database، يمكن اختيار `{ storage: 'firestore' }` أو `{ storage: 'realtime' }` بلا تحويل للنوع.

<!-- truncate -->

كان المحوّلان يعملان وقت التشغيل أصلًا. ويضيف هذا الإصدار اسميهما إلى `StorageType` ويحدّث إرشادات الإصدار في README؛ ولا يغيّر السلوك وقت التشغيل. ينبغي تسجيل محوّل Firebase الاختياري قبل اختياره، واختبار المسار الذي يستخدمه التطبيق.

الترقية بالأمر:

```bash
yarn add strata-storage@3.1.4
```

سجل الإصدار بدقة في [سجل التغييرات الكامل](/reference/changelog).

يبيّن [دليل Firebase](/guides/platforms/firebase) كيفية تسجيل محوّلي Firestore وRealtime Database قبل اختيارهما.
