---
description: "ब्राउज़र में Strata Storage: ब्राउज़र के लिए तैयार इंस्टेंस से शुरू करें, टैब के बीच बदलाव देखें, service worker के साथ काम करें, और कोटा व टिकाऊपन संभालें।"
---

# वेब प्लैटफ़ॉर्म गाइड

Strata Storage के ब्राउज़र अडैप्टर, ब्राउज़र के कई तरह के स्टोरेज पर एक ही की/वैल्यू API देते हैं। डेटा कितना टिकेगा, कोटा कितना है और वह उपलब्ध है या नहीं, यह अब भी आपके चुने अडैप्टर से तय होता है।

## ब्राउज़र के लिए तैयार इंस्टेंस से शुरू करें {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` memory, localStorage, sessionStorage, IndexedDB, cookies और Cache अडैप्टर रजिस्टर करता है। यह पहले इस्तेमाल पर शुरू होता है। `storage` विकल्प न दिया जाए, तो Strata `defaultStorages` को क्रम से आज़माता है और पहला उपलब्ध, रजिस्टर किया हुआ अडैप्टर लेता है; वह रफ़्तार मापकर सबसे तेज़ स्टोरेज नहीं चुनता।

स्टोरेज ख़ुद चुनना हो, तो:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

वेब स्टोरेज मिलेगा या नहीं और कोटा कितना होगा, यह ब्राउज़र, स्टोरेज की सेटिंग, ब्राउज़िंग मोड और डिवाइस पर निर्भर है। हर ज़रूरी ब्राउज़र में, रीलोड के बाद वापस पढ़कर जाँचें। हर अडैप्टर क्या रखता है, यह [अडैप्टर के नक्शे](../../api/adapters/README.md) में देखें।

## टैब के बीच बदलाव {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

टैब के बीच की ख़बर से लिखाई सभी टैब में एक साथ पूरी होने वाली नहीं बन जाती। जो काम दोहराया नहीं जाना चाहिए, उसके लिए सर्वर या तालमेल का कोई तरीक़ा रखें।

## Service worker {#service-workers}

Strata के Cache अडैप्टर को `window` चाहिए और वह ब्राउज़र के पेज में JSON में बदले जा सकने वाले की/वैल्यू डेटा के लिए है। यह service worker के अंदर ब्राउज़र के रिक्वेस्ट/जवाब वाले कैश का इंटरफ़ेस नहीं है। उस स्कोप में ऐप शेल या HTTP जवाब के लिए ब्राउज़र का Cache API इस्तेमाल करें:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

अपने ऐप के लिए कैश का वर्शन और अपडेट का नियम तय करें। नमूना सिर्फ़ इंस्टॉल होना दिखाता है; उसमें ऑफ़लाइन फ़ॉलबैक या अपडेट का इंतज़ाम नहीं है।

## कोटा और टिकाऊ स्टोरेज {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` ब्राउज़र से अनुमति माँगता है; यह गारंटी नहीं कि IndexedDB या Cache का डेटा यूज़र के हर काम के बाद बचा रहेगा। विफल लिखाई संभालें और ज़रूरी डेटा के लिए रिकवरी का रास्ता रखें।

ऐप की लिखाई कतार के लिए [ऑफ़लाइन सपोर्ट का उदाहरण](../../examples/offline-support.md) देखें। दोबारा भेजे गए कामों का दोहराव सर्वर को हटाना होगा।
