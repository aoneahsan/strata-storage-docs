---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 Android का बिल्ड ठीक करता है: मौजूदा Android Gradle Plugin वाले ऐप strata-storage फिर कॉन्फ़िगर कर सकते हैं (ISSUE-12)। API या डेटा वही है।"
---

Android: मौजूदा AGP वाले ऐप strata-storage को फिर से कॉन्फ़िगर कर पाते हैं (ISSUE-12)।

<!-- truncate -->

## क्या ठीक हुआ {#fixed}

- **Android: मौजूदा AGP वाले ऐप `:strata-storage` को कॉन्फ़िगर नहीं कर पाते थे** (ISSUE-12)। `android/build.gradle` में `getDefaultProguardFile('proguard-android.txt')` था, जिसे Android Gradle Plugin के मौजूदा वर्शन कॉन्फ़िगरेशन के समय ही ठुकरा देते हैं, क्योंकि उसमें `-dontoptimize` है। इसलिए लाइब्रेरी में `minifyEnabled false` होने पर भी पूरे ऐप का बिल्ड विफल होता था। अब Capacitor के हर आधिकारिक प्लगइन की तरह `proguard-android-optimize.txt` इस्तेमाल होता है। JavaScript या API में कोई बदलाव नहीं।

पूरा इतिहास: [चेंजलॉग](/reference/changelog)। इंस्टॉल करें: `yarn add strata-storage@3.0.1`।

Android पर नेटिव अडैप्टर सेट कर रहे हैं? [Android गाइड](/guides/platforms/android) में Capacitor प्लगइन के बारे में है और यह भी कि हर अडैप्टर कौन-सा स्टोर इस्तेमाल करता है।
