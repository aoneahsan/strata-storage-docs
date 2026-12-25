---
title: "الانتقال إلى Strata Storage"
sidebar_label: "نظرة عامة"
description: "أدلة خطوة بخطوة للانتقال إلى Strata Storage من localForage وDexie.js و‎@capacitor/preferences وتسع مكتبات تخزين أخرى، بحقائق مؤرخة."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال إلى Strata Storage

يقابل كل دليل أدناه استدعاءات المكتبة بـ `storage.set()` وأخواتها، ويبيّن كيف تُنسخ البيانات الموجودة، ويقول متى لا ينبغي الانتقال أصلًا. وعدة من هذه المكتبات خيار أفضل لمهمة أضيق.

تتبع كلها الترتيب نفسه: تثبيت Strata بجوار المكتبة القديمة، والنسخ مرة واحدة خلف علم، وقراءة مفاتيح حقيقية، ثم إزالة المكتبة القديمة في إصدار لاحق حتى يجد التراجع بياناته.

| المكتبة | ما هي | آخر تحقق |
|---|---|---|
| [localForage](./localforage.md) | مخزن مفاتيح وقيم غير متزامن للمتصفحات يكتب في IndexedDB أو WebSQL ويرجع إلى localStorage، بواجهة تشبه localStorage. | 24 ديسمبر 2026 |
| [idb-keyval](./idb-keyval.md) | مخزن مفاتيح وقيم صغير جدًا قائم على Promise فوق IndexedDB، مع get وset وdel وبضع دوال للدفعات. | 24 ديسمبر 2026 |
| [Dexie.js](./dexie.md) | مكتبة تغلّف IndexedDB بمخطط واستعلامات وعمليات جماعية، مع خدمة مزامنة اختيارية مدفوعة اسمها Dexie Cloud. | 24 ديسمبر 2026 |
| [store2](./store2.md) | غلاف صغير فوق localStorage وsessionStorage يضيف معالجة JSON وnamespace ومساحة تدوم ما دامت الصفحة مفتوحة. | 24 ديسمبر 2026 |
| [‎@capacitor/preferences](./capacitor-preferences.md) | إضافة Capacitor الرسمية لمخزن نصي صغير من المفاتيح والقيم، بدعم UserDefaults على iOS وSharedPreferences على Android وlocalStorage على الويب. | 24 ديسمبر 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | إضافة Capacitor من المجتمع لتخزين أسرار نصية في iOS Keychain وفي SharedPreferences على Android بدعم Keystore. | 24 ديسمبر 2026 |
| [‎@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | إضافة لـ Capacitor 9 لتخزين آمن للمفاتيح والقيم في iOS Keychain (مع مزامنة iCloud Keychain اختيارية)، وعلى Android في ملف للتطبيق مشفّر بـ AES-GCM بمفتاح من Android KeyStore. | 24 ديسمبر 2026 |
| [‎@capacitor-community/sqlite](./capacitor-community-sqlite.md) | إضافة Capacitor من المجتمع لقواعد SQLite الأصلية وعلى Electron، مع تشفير SQLCipher في الأصلي وطبقة ويب عبر jeep-sqlite. | 24 ديسمبر 2026 |
| [‎@ionic/storage](./ionic-storage.md) | أداة تخزين المفاتيح والقيم من Ionic المبنية على localForage: ‏IndexedDB وlocalStorage مباشرة، وSQLite عبر مشغّل إضافي، والتشفير عبر Ionic Secure Storage. | 24 ديسمبر 2026 |
| [idb](./idb.md) | مكتبة صغيرة تعكس واجهة IndexedDB مع Promise وتحسينات في سهولة الاستخدام، للمتصفحات الحديثة. | 24 ديسمبر 2026 |
| [unstorage](./unstorage.md) | طبقة مفاتيح وقيم شاملة من UnJS بمشغّلات قابلة للتركيب للذاكرة ونظام الملفات وتخزين المتصفح وCapacitor Preferences وقواعد البيانات ومخازن الكائنات السحابية. | 24 ديسمبر 2026 |
| [js-cookie](./js-cookie.md) | واجهة JavaScript صغيرة في جانب العميل لقراءة ملفات تعريف الارتباط وكتابتها وحذفها مع سماتها. | 24 ديسمبر 2026 |

الحقائق في كل دليل مأخوذة من صفحات المكتبة نفسها ومن سجل npm، مع مصدر وتاريخ بجوار كل منها. وتضع [صفحات المقارنة](https://stratastorage.aoneahsan.com/compare) على الموقع الرئيسي الحقائق نفسها جنبًا إلى جنب.
