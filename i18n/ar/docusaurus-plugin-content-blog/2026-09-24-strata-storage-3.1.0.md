---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "يضيف Strata Storage 3.1.0 ‏importRawSync، التي تتبنى إدخالًا خارجيًا واحدًا من localStorage أو sessionStorage بصيغة Strata، مع إصلاحات ذلك الإصدار."
---

تتبنى importRawSync إدخالًا خارجيًا واحدًا من localStorage أو sessionStorage؛ وعادت البادئة إلى مفاتيح sessionStorage ‏(ISSUE-13).

<!-- truncate -->

## ما أُضيف {#added}

- **`importRawSync(rawKey, key, options)`**: تتبنى إدخالًا خارجيًا واحدًا من `localStorage` / `sessionStorage`، محددًا بمفتاحه الفعلي الدقيق، في مفتاح Strata، وتحذف الأصل. وهي مسار الترحيل للبيانات التي كتبها شيء غير هذه المكتبة (مخزن zustand سابق لـ Strata، أو استدعاء `setItem` خام)، والتي تتعمد المسارات الضمنية ألا تتبناها أبدًا. يُحفظ النص الخام كما هو؛ وتفوز القيمة الموجودة في `key` ولا يُنقل شيء. ظهرت الحاجة إليها أثناء نقل مخازن zustand الـ 22 في ZTools إلى Strata.

## ما أُصلح {#fixed}

- **لم تكن مفاتيح `sessionStorage` تحمل بادئة** (ISSUE-13). وثّق 3.0.0 منطقتي الويب كلتيهما على أنهما تُكتبان تحت `strata:`، لكن مُنشئ `SessionStorageAdapter` كان يجعل بادئته الافتراضية `''`، فيلغي القيمة الافتراضية المشتركة. وهو يستخدم الآن `DEFAULT_WEB_KEY_PREFIX`؛ وتنتقل مفاتيح الأغلفة المجردة الموجودة من تلقاء نفسها عند القراءة.

السجل الكامل: [سجل التغييرات](/reference/changelog). التثبيت: `yarn add strata-storage@3.1.0`.

في [مرجع `importRawSync()`](/api/core/strata#importrawsync) التوقيع والقيمة المعادة والحالات التي تعيد فيها `null`.
