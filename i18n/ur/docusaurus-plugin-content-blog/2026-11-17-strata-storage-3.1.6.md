---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 انکرپشن، کمپریشن اور سنک کا کوڈ تب تک آپ کے بنڈل میں نہیں لاتا جب تک آپ انہیں آن نہ کریں؛ منیفائی ہو کر یہ تقریباً 11 kB ہے۔ API نہیں بدلا۔"
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

جن اسٹورز میں [انکرپشن](/guides/features/encryption)، [کمپریشن](/guides/features/compression) اور [سنک](/guides/features/sync) بند ہوں، ان کے ساتھ اب ان کا کوڈ نہیں آتا۔

<!-- truncate -->

`Strata` اب یہ تینوں مینیجر `initialize()` کے دوران لوڈ کرتا ہے، اور وہ بھی صرف تب جب آپ کی کنفیگریشن وہ خصوصیت آن کرے۔ منیفائی ہو کر یہ تقریباً 11 kB کوڈ ہے۔ پیکیج استعمال کرنے والی ایک ایپ میں پہلا لوڈ gzip کے بعد 3.3 kB کم ہوا۔ API اور رن ٹائم کا رویہ نہیں بدلا، اور تینوں مینیجر اب بھی ایکسپورٹ ہوتے ہیں۔

یہ تحریر 24 دسمبر 2026 کو تبدیلیوں کے ریکارڈ سے لکھی گئی۔ موجودہ ورژن کے لیے [تبدیلیوں کا ریکارڈ](/reference/changelog) دیکھیں۔
