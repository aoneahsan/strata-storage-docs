---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 میں API نہیں بدلا: انسٹال اسکرپٹ ہٹ گیا، CLI اب bin/ میں ہے، اور Android SDK کی متبادل ویلیوز 36 ہیں۔ آپ کے لیے اس کا مطلب یہاں ہے۔"
---

API میں کوئی تبدیلی نہیں: انسٹال اسکرپٹ ہٹ گیا، CLI اب bin/ میں ہے، اور Android SDK کی متبادل ویلیوز 36 ہیں۔

<!-- truncate -->

JavaScript یا API میں کوئی تبدیلی نہیں: `dist/` ورژن 3.1.1 کے برابر ہے۔

## جو ہٹایا گیا {#removed}

- **`postinstall` اسکرپٹ۔** پیکیج انسٹال کرنے سے اب آپ کے پراجیکٹ میں کچھ نہیں چلتا؛ یہ جو سیٹ اپ کے قدم دکھاتا تھا (Capacitor ایپس کے لیے `npx cap sync` سمیت) وہ README کے فوری آغاز میں ہیں۔

## جو بدلا {#changed}

- **`npx strata-storage` CLI، `scripts/` سے `bin/` میں منتقل ہوا۔** کمانڈ وہی ہے۔
- **Android:** متبادل `compileSdkVersion` اور `targetSdkVersion` (جو تبھی استعمال ہوتے ہیں جب آپ کی ایپ انہیں سیٹ نہ کرے) اب 36 ہیں۔ آپ کی ایپ کی اپنی ویلیوز اب بھی ترجیح رکھتی ہیں۔
- **بلڈ اور جانچیں:** اپنے بلڈ اسکرپٹ کی جگہ `tsc` + `tsc-alias` ہیں، اور `yarn gates` میں typecheck،‏ lint،‏ build اور بنے ہوئے `dist/` پر Vitest کے ٹیسٹ چلتے ہیں (اسٹوریج کی کیز پہچاننے کی جانچ اور README میں ورژن کی سطر)۔

پوری تاریخ: [تبدیلیوں کا ریکارڈ](/reference/changelog)۔ انسٹال: `yarn add strata-storage@3.1.2`۔

[انسٹالیشن کے صفحے](/installation) پر پیکیج اور اختیاری Capacitor اڈاپٹرز انسٹال کرنے کے موجودہ قدم ہیں۔
