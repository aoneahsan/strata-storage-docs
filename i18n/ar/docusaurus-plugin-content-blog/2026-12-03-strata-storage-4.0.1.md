---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "يحدّث Strata Storage 4.0.1 أدوات التطوير وأدوات تطبيق Android التجريبي لتطبيقات Capacitor 9 مع إبقاء واجهة التخزين وصيغ البيانات بلا تغيير."
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## ما الذي تغيّر في Strata Storage 4.0.1؟ {#what-changed-in-strata-storage-401}

يحدّث Strata Storage 4.0.1 أدوات التطوير وأدوات تطبيق Android التجريبي لتطبيقات Capacitor 9 مع إبقاء واجهة التخزين وصيغ البيانات بلا تغيير. ينتقل Android Gradle Plugin إلى 9.5.3 وGradle إلى 9.9.3 وGoogle Services إلى 4.6.0 وAndroidX WebKit إلى 1.18.0.

<!-- truncate -->

يفشل بناء مكتبة Android الآن عند أخطاء lint. ويقلّص إصدار التطبيق التجريبي الموارد ليكتمل تقرير lint. وتبقى اعتماديات وقت التشغيل صفرًا. ونطاق الاعتمادية النظيرة Capacitor 9 بلا تغيير. وإذا كان التطبيق يستخدم Capacitor 8، فيمكنه البقاء على 3.x، وهو خط لا تصدر له إصدارات جديدة.

ترقية تطبيق Capacitor 9 بالأمر:

```bash
yarn add strata-storage@4.0.1
```

سجل الإصدار في [سجل التغييرات الكامل](https://stratastorage-docs.aoneahsan.com/reference/changelog/).

لإعداد Capacitor 9 نفسه، يُتبع [دليل Capacitor](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/) ثم [التحقق على الجهاز](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
