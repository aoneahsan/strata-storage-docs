---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 वैकल्पिक Firebase अडैप्टर के नाम StorageType में जोड़ता है, ताकि { storage: 'firestore' } और { storage: 'realtime' } बिना cast के टाइप-चेक हों।"
---

वर्शन 3.1.4 वैकल्पिक Firebase अडैप्टर के TypeScript वाले नाम ठीक करता है। Firestore या Realtime Database अडैप्टर रजिस्टर करने के बाद `{ storage: 'firestore' }` या `{ storage: 'realtime' }` बिना type cast के चुना जा सकता है।

<!-- truncate -->

अडैप्टर रनटाइम पर पहले से चलते थे। यह रिलीज़ उनके नाम `StorageType` में जोड़ती है और README में रिलीज़ के निर्देश ताज़ा करती है; रनटाइम का व्यवहार नहीं बदलता। वैकल्पिक Firebase अडैप्टर चुनने से पहले उसे रजिस्टर करें, और आपका ऐप जो रास्ता इस्तेमाल करता है उसे जाँचें।

अपग्रेड करने के लिए:

```bash
yarn add strata-storage@3.1.4
```

रिलीज़ का पूरा रिकॉर्ड [चेंजलॉग](/reference/changelog) में पढ़ें।

[Firebase गाइड](/guides/platforms/firebase) में है कि Firestore और Realtime Database अडैप्टर चुनने से पहले उन्हें रजिस्टर कैसे करें।
