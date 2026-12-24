---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "يصلح Strata Storage 3.0.1 بناء Android: تستطيع التطبيقات على Android Gradle Plugin حالي ضبط strata-storage من جديد (ISSUE-12). لا تغيير في الواجهة ولا البيانات."
---

‏Android: تضبط التطبيقات المستخدمة للحزمة على AGP الحالي strata-storage من جديد (ISSUE-12).

<!-- truncate -->

## ما أُصلح {#fixed}

- **Android: كانت التطبيقات المستخدمة للحزمة على AGP الحالي تفشل في ضبط `:strata-storage`** ‏(ISSUE-12). كان `android/build.gradle` يشير إلى `getDefaultProguardFile('proguard-android.txt')`، وترفضه الإصدارات الحالية من Android Gradle Plugin وقت الضبط لأنه يتضمن `-dontoptimize`، فيفشل بناء التطبيق كله مع أن المكتبة تضبط `minifyEnabled false`. وهو يستخدم الآن `proguard-android-optimize.txt`، مثل كل إضافات Capacitor الرسمية. لا تغيير في JavaScript ولا الواجهة.

السجل الكامل: [سجل التغييرات](/reference/changelog). التثبيت: `yarn add strata-storage@3.0.1`.

لإعداد المحوّلات الأصلية على Android، يشرح [دليل Android](/guides/platforms/android) إضافة Capacitor والمخزن الذي يستخدمه كل محوّل.
