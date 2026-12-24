---
title: "دعم React Native"
topics: [react-native, capacitor]
description: "لماذا لا تعمل محوّلات Strata Storage الأصلية في React Native: فهي تعتمد على إضافات Capacitor وبيئة تشغيله. وما البديل لتطبيق React Native."
---

# دعم React Native

لا يسجل Strata Storage محوّلات تخزين لـ React Native. تستخدم المحوّلات الأصلية المصدَّرة من `strata-storage/capacitor` إضافات Capacitor وتتطلب بيئة تشغيل Capacitor. فلا يستطيع تطبيق React Native استخدامها باختيار `secure` أو `sqlite` أو `preferences` في `defaultStorages`.

لتطبيق ويب أو Capacitor، يفيد [مثال Capacitor](./capacitor-app.md) و[دليل المنصة](../guides/platforms/capacitor.md). ولتطبيق React Native، تُستخدم مكتبة تخزين لها محوّلات مبنية لبيئة التشغيل تلك. ولا تدّعي هذه الحزمة أي تكامل مع React Native ولا خيارًا للقياسات الحيوية.
