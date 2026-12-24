---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 में एन्क्रिप्शन, कम्प्रेशन और सिंक का कोड तब तक आपके बंडल में नहीं आता जब तक आप उन्हें चालू न करें: मिनिफ़ाई करने के बाद क़रीब 11 kB। API वही है।"
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

जिन स्टोर में [एन्क्रिप्शन](/guides/features/encryption), [कम्प्रेशन](/guides/features/compression) और [सिंक](/guides/features/sync) बंद हैं, उनमें अब इनका कोड नहीं आता।

<!-- truncate -->

`Strata` अब ये तीनों मैनेजर `initialize()` के दौरान लोड करता है, और तभी जब आपके कॉन्फ़िगरेशन में वह फ़ीचर चालू हो। यह मिनिफ़ाई करने के बाद क़रीब 11 kB कोड है। पैकेज इस्तेमाल करने वाले एक ऐप में पहला लोड gzip के बाद 3.3 kB घटा। API और रनटाइम का व्यवहार पहले जैसा है, और तीनों मैनेजर अब भी एक्सपोर्ट होते हैं।

24 दिसंबर 2026 को चेंजलॉग से लिखा गया। मौजूदा वर्शन के लिए [चेंजलॉग](/reference/changelog) देखें।
