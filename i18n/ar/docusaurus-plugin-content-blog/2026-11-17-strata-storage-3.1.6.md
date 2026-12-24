---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "يُبقي Strata Storage 3.1.6 شيفرة التشفير والضغط والمزامنة خارج حزمة التطبيق حتى تفعيلها، أي نحو 11 kB بعد التصغير. والواجهة بلا تغيير."
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

المخازن التي تترك [التشفير](/guides/features/encryption) و[الضغط](/guides/features/compression) و[المزامنة](/guides/features/sync) متوقفة لم تعد تحمل شيفرتها.

<!-- truncate -->

تحمّل `Strata` الآن هذه المديرات الثلاثة أثناء `initialize()`، وفقط عندما تفعّل الإعدادات الميزة. وهذا نحو 11 kB من الشيفرة المصغّرة. وفي أحد التطبيقات التي تستخدم الحزمة، انخفض التحميل الأول بمقدار 3.3 kB بعد gzip. والواجهة والسلوك وقت التشغيل بلا تغيير، ولا تزال المديرات الثلاثة كلها مصدَّرة.

كُتب في 24 ديسمبر 2026 من سجل التغييرات. الإصدار الحالي في [سجل التغييرات](/reference/changelog).
