---
title: "React Native کی سپورٹ"
topics: [react-native, capacitor]
description: "Strata Storage کے نیٹو اڈاپٹرز React Native میں کیوں نہیں چلتے: انہیں Capacitor پلگ اِنز اور Capacitor رن ٹائم چاہیے۔ React Native ایپ اس کی جگہ کیا کر سکتی ہے۔"
---

# React Native کی سپورٹ

Strata Storage،‏ React Native کے اسٹوریج اڈاپٹرز رجسٹر نہیں کرتا۔ `strata-storage/capacitor` سے ایکسپورٹ ہونے والے نیٹو اڈاپٹرز Capacitor پلگ اِنز استعمال کرتے ہیں اور انہیں Capacitor رن ٹائم چاہیے۔ `defaultStorages` میں `secure`، `sqlite` یا `preferences` لکھنے سے React Native ایپ انہیں استعمال نہیں کر سکتی۔

ویب یا Capacitor ایپ کے لیے [Capacitor کی مثال](./capacitor-app.md) اور [پلیٹ فارم گائیڈ](../guides/platforms/capacitor.md) دیکھیں۔ React Native کے لیے ایسی اسٹوریج لائبریری لیں جس کے اڈاپٹرز اسی رن ٹائم کے لیے بنے ہوں۔ یہ پیکیج React Native کی سپورٹ یا بایومیٹرک آپشن کا کوئی دعویٰ نہیں کرتا۔
