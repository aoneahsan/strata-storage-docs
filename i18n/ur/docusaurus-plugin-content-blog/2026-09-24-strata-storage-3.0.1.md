---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 میں Android کا بلڈ ٹھیک ہوا: موجودہ Android Gradle Plugin والی ایپس پھر سے strata-storage کنفیگر کر سکتی ہیں (ISSUE-12)۔ API یا ڈیٹا نہیں بدلا۔"
---

Android: موجودہ AGP والی ایپس پھر سے strata-storage کنفیگر کر سکتی ہیں (ISSUE-12)۔

<!-- truncate -->

## درستیاں {#fixed}

- **Android: موجودہ AGP والی ایپس `:strata-storage` کنفیگر نہیں کر پاتی تھیں** (ISSUE-12)۔ `android/build.gradle` میں `getDefaultProguardFile('proguard-android.txt')` کا حوالہ تھا، جسے Android Gradle Plugin کے موجودہ ورژنز کنفیگر ہوتے وقت رد کر دیتے ہیں کیونکہ اس میں `-dontoptimize` ہے؛ یوں پوری ایپ کا بلڈ ناکام ہوتا تھا، حالانکہ لائبریری `minifyEnabled false` رکھتی ہے۔ اب ہر سرکاری Capacitor پلگ اِن کی طرح `proguard-android-optimize.txt` استعمال ہوتا ہے۔ JavaScript یا API میں کوئی تبدیلی نہیں۔

پوری تاریخ: [تبدیلیوں کا ریکارڈ](/reference/changelog)۔ انسٹال: `yarn add strata-storage@3.0.1`۔

Android پر نیٹو اڈاپٹرز سیٹ اپ کر رہے ہیں؟ [Android گائیڈ](/guides/platforms/android) میں Capacitor پلگ اِن اور یہ بات ہے کہ ہر اڈاپٹر کون سا اسٹور استعمال کرتا ہے۔
