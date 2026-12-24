---
description: "वेब ऐप में Strata Storage: एक पेज वाला ऐप, PWA, पहले ऑफ़लाइन चलने वाला ऐप, कई पेज की साइट, दुकान और डैशबोर्ड; साइन इन और भुगतान सर्वर के पास रहते हैं।"
---

# वेब ऐप के उदाहरण

इन उदाहरणों में Strata Storage क्लाइंट की की-वैल्यू स्थिति रखता है। साइन इन, भुगतान और साझा रिकॉर्ड अब भी सर्वर के पास हैं।

## सिंगल पेज ऐप (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

किसे क्या खोलने देना है, यह फ़ैसला सर्वर पर रखें। लोकल रखी वैल्यू से यह साबित नहीं होता कि यूज़र साइन इन है।

## प्रोग्रेसिव वेब ऐप (PWA) {#progressive-web-app-pwa}

Strata के मौजूदा Cache अडैप्टर को ब्राउज़र का `window` चाहिए, इसलिए वह service worker के अंदर उपलब्ध नहीं है। रिक्वेस्ट/जवाब कैश करने के लिए worker में ब्राउज़र का Cache API सीधे इस्तेमाल करें, और ऐप के डेटा के लिए पेज में Strata।

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## पहले ऑफ़लाइन चलने वाला ऐप {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

यह कैश से पढ़ना है। ऑफ़लाइन लिखाई के लिए ऐप की अपनी कतार, स्थिर ऑपरेशन ID और दोहराव संभालने वाला सर्वर चाहिए; सिर्फ़ ड्राफ़्ट कैश कर लेने से वह बाद में सिंक नहीं होता।

## कई पेज वाला ऐप {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

एक ही ऑरिजिन के पेज उसी namespace से पसंद पढ़ सकते हैं। साझा वेब स्टोरेज में असली की पर `strata:` प्रीफ़िक्स डिफ़ॉल्ट रूप से लगता है।

## ऑनलाइन दुकान का उदाहरण {#e-commerce-example}

ग्राहक के साइन इन या चेकआउट करने तक कार्ट का ड्राफ़्ट लोकल रह सकता है:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

दाम, स्टॉक, छूट और भुगतान की स्थिति सर्वर को फिर से निकालनी होगी। लोकल कार्ट के जोड़ को वसूली जाने वाली रक़म कभी न मानें।

## डैशबोर्ड ऐप {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` इंस्टेंस का कॉन्फ़िगरेशन है, किसी एक `set()` कॉल का विकल्प नहीं। कई यूज़र के बीच साझा डैशबोर्ड के डेटा में आख़िरी बात सर्वर की ही रहती है।

## परफ़ॉर्मेंस बेहतर करना {#performance-optimization}

Strata को डेटा के लिए इस्तेमाल करें, चलाए जाने वाले JavaScript के लिए नहीं। मॉड्यूल ब्राउज़र के आम इंपोर्ट से लोड करें, और फ़ायदा हो तो सिर्फ़ वे नतीजे कैश करें जो सीरियलाइज़ हो सकें:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## यह भी देखें {#see-also}

- [Capacitor का उदाहरण](./capacitor-app.md)
- [वेब प्लैटफ़ॉर्म गाइड](../guides/platforms/web.md)
- [सेशन की स्थिति के पैटर्न](../guides/patterns/sessions.md)
