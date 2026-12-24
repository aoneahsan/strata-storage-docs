---
title: "स्टोरेज के काम को मापना"
topics: [examples, performance]
description: "Strata Storage में पढ़ने, लिखने और लोकल क्वेरी का समय अपने ऐप में मापें: हर अडैप्टर और डिवाइस पर सीमित नमूने से, किसी और के बेंचमार्क से नहीं।"
---

# स्टोरेज के काम को मापना

स्टोरेज की रफ़्तार अडैप्टर, ब्राउज़र या डिवाइस, वैल्यू के आकार और बाक़ी ऐप पर निर्भर है। लिखकर वापस पढ़ने का वही काम मापें जो आप सच में इस्तेमाल करेंगे। Strata के API में `setMany()` मेथड नहीं है, और `indexedDB.indexes` कॉन्फ़िगरेशन भी नहीं।

- [सीमित नमूना मापें](#measure)
- [स्टोरेज का रास्ता चुनें](#path)
- [क्वेरी का ख़र्च](#query)

<a id="measure"></a>
## ⏱️ सीमित नमूना मापें {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

इसे हर ज़रूरी ब्राउज़र में असली जैसी वैल्यू के साथ चलाएँ। `writeMilliseconds` और `readMilliseconds` उसी बार के माप हैं, पूरे पैकेज की रफ़्तार का दावा नहीं। माप पूरा होने पर नमूने की कीज़ हटा दें।

<a id="path"></a>
## 🗂️ स्टोरेज का रास्ता चुनें {#path}

`memory` की वैल्यू रीलोड पर मिट जाती हैं। `localStorage` ब्राउज़र में सिंक्रोनस लिखता है। `indexedDB` ब्राउज़र का एसिंक्रोनस स्टोरेज है। डेटा का टिकना मायने रखता हो, तो अडैप्टर साफ़-साफ़ तय करें:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

कम्प्रेशन वैकल्पिक है। वह तभी चलता है जब इंस्टेंस में कॉन्फ़िगर हो, और आकार घटने वाला न हो, तो वैल्यू को बिना कम्प्रेस किए रख सकता है:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

नमूने के `articleText` की जगह अपने ऐप की वैल्यू रखें। किसी काम के लिए कम्प्रेशन चालू करने से पहले, असली जैसी लिखाई और रीड को कम्प्रेशन के साथ और उसके बिना मिलाकर देखें।

<a id="query"></a>
## 🔎 क्वेरी का ख़र्च {#query}

`storage.query()` चुने हुए अडैप्टर की कीज़ एक-एक करके देखता है और मिलान से पहले हर वैल्यू डीकोड करता है। Strata के की/वैल्यू API से न IndexedDB के इंडेक्स मिलते हैं, न SQL के। बड़े या साझा डेटा के लिए सर्वर पर क्वेरी करें; लोकल क्वेरी सीमित रखें और उसी डिवाइस पर मापें जहाँ ऐप चलेगा।
