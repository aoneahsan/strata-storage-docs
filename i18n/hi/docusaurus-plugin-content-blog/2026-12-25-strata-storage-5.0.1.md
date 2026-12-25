---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "एन्क्रिप्टेड राइट अब हर बनी हुई कुंजी को मेमोरी में नहीं रखते, और जिन छह विकल्पों से कभी कुछ नहीं होता था, उन पर अब यही लिखा है।"
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.1 में क्या बदला? {#what-changed-in-strata-storage-501}

एन्क्रिप्शन कुंजियों के कैश की अब एक सीमा है। हर [एन्क्रिप्टेड राइट](/guides/features/encryption/) नया सॉल्ट इस्तेमाल करता है, इसलिए हर बार एक नई बनी कुंजी जुड़ती थी और पेज बंद होने तक मेमोरी में रहती थी। अब सबसे नई 100 कुंजियाँ रखी जाती हैं।

<!-- truncate -->

जिन [विकल्पों](/configuration/) से कभी कुछ नहीं होता था, उन पर अब यही लिखा है: `native`, सबसे ऊपर के स्तर का `cache`, `performance`, `debug.logOperations`, `debug.logPerformance` और `sync.interval`। टाइप की जाँच में ये अब भी पास होते हैं और इनका अब भी कोई असर नहीं होता; अगला मेजर वर्शन इन्हें हटा देगा।

`rxjs`, जिसे `strata-storage/angular` इम्पोर्ट करता है, अब वैकल्पिक peer डिपेंडेंसी के तौर पर दर्ज है। सबसे बड़ी सोर्स फ़ाइलें छोटी फ़ाइलों में बाँटी गई हैं। पैकेज क्या एक्सपोर्ट करता है और कैसे काम करता है, यह पहले जैसा है।

Capacitor 9 वाला ऐप अपग्रेड करने के लिए:

```bash
yarn add strata-storage@5.0.1
```

रिलीज़ का रिकॉर्ड [पूरे चेंजलॉग](https://stratastorage-docs.aoneahsan.com/reference/changelog/) में पढ़ें।
