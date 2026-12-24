---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 نے اختیاری Firebase اڈاپٹرز کے نام StorageType میں شامل کیے، اس لیے { storage: 'firestore' } اور { storage: 'realtime' } کسی cast کے بغیر درست مانے جاتے ہیں۔"
---

ورژن 3.1.4 اختیاری Firebase اڈاپٹرز کے TypeScript نام درست کرتا ہے۔ Firestore یا Realtime Database اڈاپٹر رجسٹر کرنے کے بعد آپ کسی type cast کے بغیر `{ storage: 'firestore' }` یا `{ storage: 'realtime' }` چن سکتے ہیں۔

<!-- truncate -->

رن ٹائم پر یہ اڈاپٹرز پہلے سے چلتے تھے۔ یہ ریلیز ان کے نام `StorageType` میں شامل کرتی ہے اور README میں ریلیز کی ہدایات تازہ کرتی ہے؛ رن ٹائم کا رویہ نہیں بدلتا۔ اختیاری Firebase اڈاپٹر کو چننے سے پہلے رجسٹر کریں، اور جو راستہ آپ کی ایپ استعمال کرتی ہے اسے جانچیں۔

اپ گریڈ کی کمانڈ:

```bash
yarn add strata-storage@3.1.4
```

ریلیز کی پوری تفصیل [تبدیلیوں کے ریکارڈ](/reference/changelog) میں پڑھیں۔

[Firebase گائیڈ](/guides/platforms/firebase) دکھاتی ہے کہ Firestore اور Realtime Database اڈاپٹرز کو چننے سے پہلے رجسٹر کیسے کریں۔
