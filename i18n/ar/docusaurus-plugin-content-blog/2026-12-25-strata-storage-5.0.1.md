---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "لم تعد الكتابات المشفّرة تُبقي كل مفتاح مشتق في الذاكرة، ووُسمت ستة خيارات لم تكن تفعل شيئًا بأنها مهملة. والسلوك وصيغ البيانات كما هما."
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## ما الذي تغيّر في Strata Storage 5.0.1؟ {#what-changed-in-strata-storage-501}

أصبح لذاكرة مفاتيح التشفير المؤقتة حد. تستخدم [كل كتابة مشفّرة](/guides/features/encryption/) salt جديدًا، فكانت كل واحدة تضيف مفتاحًا مشتقًا يبقى في الذاكرة حتى تُغلق الصفحة. يُحتفظ الآن بأحدث 100 مفتاح.

<!-- truncate -->

وُسمت [الخيارات التي لم تكن تفعل شيئًا](/configuration/) بأنها كذلك: `native`، و`cache` في المستوى الأعلى، و`performance`، و`debug.logOperations`، و`debug.logPerformance`، و`sync.interval`. ما زالت تجتاز فحص الأنواع وما زالت بلا أثر، ويزيلها الإصدار الرئيسي التالي.

أُعلن عن `rxjs`، الذي تستورده `strata-storage/angular`، بوصفه اعتمادية peer اختيارية. قُسّمت أكبر ملفات المصدر إلى ملفات أصغر. وما تصدّره الحزمة وسلوكها كما هما.

ترقية تطبيق Capacitor 9 بالأمر:

```bash
yarn add strata-storage@5.0.1
```

سجل الإصدار في [سجل التغييرات الكامل](https://stratastorage-docs.aoneahsan.com/reference/changelog/).
