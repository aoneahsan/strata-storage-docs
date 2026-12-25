---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "انکرپٹڈ رائٹس اب ہر بنی ہوئی کلید کو میموری میں نہیں رکھتیں، اور جن چھ آپشنز سے کبھی کچھ نہیں ہوتا تھا، ان پر اب یہی لکھا ہے۔"
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.1 میں کیا بدلا؟ {#what-changed-in-strata-storage-501}

انکرپشن کی کلیدوں کے کیش کی اب ایک حد ہے۔ ہر [انکرپٹڈ رائٹ](/guides/features/encryption/) نیا سالٹ استعمال کرتی ہے، اس لیے ہر بار ایک نئی بنی کلید بڑھتی تھی اور صفحہ بند ہونے تک میموری میں رہتی تھی۔ اب سب سے نئی 100 کلیدیں رکھی جاتی ہیں۔

<!-- truncate -->

جن [آپشنز](/configuration/) سے کبھی کچھ نہیں ہوتا تھا، ان پر اب یہی لکھا ہے: `native`، سب سے اوپر کی سطح کا `cache`، `performance`، `debug.logOperations`، `debug.logPerformance` اور `sync.interval`۔ ٹائپ کی جانچ میں یہ اب بھی پاس ہوتے ہیں اور ان کا اب بھی کوئی اثر نہیں ہوتا؛ اگلا میجر ورژن انہیں ہٹا دے گا۔

`rxjs`، جسے `strata-storage/angular` امپورٹ کرتا ہے، اب اختیاری peer ڈیپنڈنسی کے طور پر درج ہے۔ سب سے بڑی سورس فائلیں چھوٹی فائلوں میں بانٹ دی گئی ہیں۔ پیکیج کیا ایکسپورٹ کرتا ہے اور کیسے کام کرتا ہے، یہ پہلے جیسا ہے۔

Capacitor 9 والی ایپ کو یوں اپ گریڈ کریں:

```bash
yarn add strata-storage@5.0.1
```

ریلیز کی تفصیل کے لیے [تبدیلیوں کا پورا ریکارڈ](https://stratastorage-docs.aoneahsan.com/reference/changelog/) پڑھیں۔
