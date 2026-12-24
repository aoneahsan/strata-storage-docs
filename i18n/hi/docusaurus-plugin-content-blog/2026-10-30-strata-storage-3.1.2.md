---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 में API का कोई बदलाव नहीं: इंस्टॉल स्क्रिप्ट हट गई, CLI bin/ में गया, और Android SDK के फ़ॉलबैक अब 36 हैं। आपके लिए इसका मतलब।"
---

API में कोई बदलाव नहीं: इंस्टॉल स्क्रिप्ट हट गई, CLI bin/ में चला गया, और Android SDK के फ़ॉलबैक 36 हैं।

<!-- truncate -->

JavaScript या API में कोई बदलाव नहीं: `dist/` 3.1.1 वाले के बराबर है।

## क्या हटाया गया {#removed}

- **`postinstall` स्क्रिप्ट।** पैकेज इंस्टॉल करने पर अब आपके प्रोजेक्ट में कुछ नहीं चलता; सेटअप के जो चरण वह दिखाती थी (Capacitor ऐप के लिए `npx cap sync` समेत), वे README के क्विक स्टार्ट में हैं।

## क्या बदला {#changed}

- **`npx strata-storage` CLI, `scripts/` से `bin/` में चला गया।** कमांड वही है।
- **Android:** फ़ॉलबैक `compileSdkVersion` और `targetSdkVersion` (जो तभी लगते हैं जब आपका ऐप इन्हें न दे) अब 36 हैं। आपके ऐप की अपनी वैल्यू अब भी पहले मानी जाती हैं।
- **बिल्ड और जाँचें:** अपनी बिल्ड स्क्रिप्ट की जगह `tsc` + `tsc-alias` आ गए, और `yarn gates` typecheck, lint, build और बने हुए `dist/` पर Vitest के टेस्ट चलाता है (स्टोरेज किसका है, यह तय करने वाली जाँच और README की वर्शन वाली पंक्ति)।

पूरा इतिहास: [चेंजलॉग](/reference/changelog)। इंस्टॉल करें: `yarn add strata-storage@3.1.2`।

पैकेज और वैकल्पिक Capacitor अडैप्टर इंस्टॉल करने के मौजूदा चरण [इंस्टॉलेशन पेज](/installation) पर हैं।
