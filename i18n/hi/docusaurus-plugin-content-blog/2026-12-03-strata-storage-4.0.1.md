---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 में Capacitor 9 वाले ऐप के लिए डेवलपमेंट और Android डेमो का टूलचेन ताज़ा हुआ है; स्टोरेज API और डेटा के फ़ॉर्मैट पहले जैसे हैं।"
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 4.0.1 में क्या बदला? {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 में Capacitor 9 वाले ऐप के लिए डेवलपमेंट और Android डेमो का टूलचेन ताज़ा हुआ है; स्टोरेज API और डेटा के फ़ॉर्मैट पहले जैसे हैं। Android Gradle Plugin 9.5.3 पर, Gradle 9.9.3 पर, Google Services 4.6.0 पर और AndroidX WebKit 1.18.0 पर आ गए हैं।

<!-- truncate -->

Android लाइब्रेरी का बिल्ड अब lint के एरर पर विफल होता है। डेमो की रिलीज़ resources घटाती है, ताकि उसकी lint रिपोर्ट पूरी हो। रनटाइम डिपेंडेंसी अब भी शून्य हैं। Capacitor 9 की peer सीमा वही है। आपका ऐप Capacitor 8 पर हो, तो वह 3.x पर रह सकता है, पर उसकी नई रिलीज़ नहीं आएगी।

Capacitor 9 वाला ऐप अपग्रेड करने के लिए:

```bash
yarn add strata-storage@4.0.1
```

रिलीज़ का रिकॉर्ड [पूरे चेंजलॉग](https://stratastorage-docs.aoneahsan.com/reference/changelog/) में पढ़ें।

Capacitor 9 के सेटअप के लिए पहले [Capacitor गाइड](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/) पर चलें और फिर [डिवाइस पर जाँच](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/) की गाइड पर।
