---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 में importRawSync जुड़ा है, जो localStorage या sessionStorage की एक बाहरी एंट्री को Strata के फ़ॉर्मैट में लाता है, साथ में उस रिलीज़ के सुधार।"
---

importRawSync, localStorage या sessionStorage की एक बाहरी एंट्री को ले आता है; sessionStorage की कीज़ पर प्रीफ़िक्स फिर लगने लगा है (ISSUE-13)।

<!-- truncate -->

## क्या जुड़ा {#added}

- **`importRawSync(rawKey, key, options)`**: `localStorage` / `sessionStorage` की किसी एक बाहरी एंट्री को, उसकी ठीक-ठीक असली की से पहचानकर, strata की में ले आता है और मूल एंट्री मिटा देता है। यह उस डेटा को लाने का रास्ता है जिसे इस लाइब्रेरी ने नहीं लिखा (strata से पहले का zustand स्टोर, सीधा `setItem`), और जिसे अपने आप चलने वाले रास्ते जान-बूझकर कभी नहीं लेते। raw स्ट्रिंग जैसी है वैसी ही रहती है; `key` पर पहले से वैल्यू हो, तो वही रहती है और कुछ नहीं हिलता। इसकी ज़रूरत ZTools के 22 zustand स्टोर strata पर लाते समय पता चली।

## क्या ठीक हुआ {#fixed}

- **`sessionStorage` की कीज़ पर प्रीफ़िक्स नहीं लगता था** (ISSUE-13)। 3.0.0 के डॉक्स में लिखा था कि वेब के दोनों स्टोर `strata:` के नीचे लिखते हैं, पर `SessionStorageAdapter` का constructor अपना प्रीफ़िक्स डिफ़ॉल्ट रूप से `''` रखता था और साझा डिफ़ॉल्ट दब जाता था। अब वह `DEFAULT_WEB_KEY_PREFIX` इस्तेमाल करता है; बिना प्रीफ़िक्स वाली पुरानी रैपर कीज़ पढ़े जाने पर ख़ुद माइग्रेट हो जाती हैं।

पूरा इतिहास: [चेंजलॉग](/reference/changelog)। इंस्टॉल करें: `yarn add strata-storage@3.1.0`।

[`importRawSync()` के रेफ़रेंस](/api/core/strata#importrawsync) में उसका signature, लौटने वाली वैल्यू और वे स्थितियाँ हैं जिनमें वह `null` लौटाता है।
