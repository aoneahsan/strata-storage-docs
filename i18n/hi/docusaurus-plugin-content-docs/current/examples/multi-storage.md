---
description: "एक Strata Storage इंस्टेंस में कई अडैप्टर: फ़ॉलबैक का क्रम, हर कॉल पर अडैप्टर, प्लैटफ़ॉर्म के हिसाब से चुनाव, और विफल लिखाई कहीं और दोबारा क्यों नहीं होती।"
---

# कई स्टोरेज के उदाहरण

Strata इंस्टेंस अपने रजिस्टर किए अडैप्टर में से चुन सकता है। डिफ़ॉल्ट सूची में से पहला उपलब्ध अडैप्टर शुरुआत में चुना जाता है; बाद में लिखाई में एरर आए, तो कहीं और अपने आप दोबारा कोशिश नहीं होती।

## फ़ॉलबैक का क्रम {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

कॉल करने वाले कोड को उपलब्धता का अपना क्रम चाहिए, तो उस काम में साफ़-साफ़ सूची दें:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## किसी ख़ास स्टोरेज के काम {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

अडैप्टर इस हिसाब से चुनें कि वैल्यू को कितना टिकना है और कोटा कितना है। पेज बंद होते ही `memory` ख़ाली हो जाता है; `sessionStorage` एक टैब तक सीमित है।

## प्लैटफ़ॉर्म के हिसाब से ढलने वाला स्टोरेज {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

नेटिव स्टोर के लिए अडैप्टर रजिस्टर करना और डिवाइस पर जाँचना ज़रूरी है। `secure` ब्राउज़र का फ़ॉलबैक नहीं है।

## स्टोरेज का माइग्रेशन {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

पुरानी की हटाने से पहले माइग्रेशन को असली डेटा पर जाँचें। पढ़ने पर null न आना यह साबित नहीं करता कि ऑब्जेक्ट वही है; यह मायने रखता हो, तो अपने ऐप की जाँच जोड़ें।

## स्टोरेज में डेटा बाँटना {#storage-load-balancing}

कौन-सा अडैप्टर कितना भरा है, यह देखकर Strata वैल्यू इधर-उधर नहीं करता। अपने ऐप के कोटे और डेटा रखने के नियमों से अडैप्टर ख़ुद चुनें।

## स्टोरेज के सिंक का तरीक़ा {#storage-sync-strategy}

टैब के बीच ख़बर के लिए `sync` कॉन्फ़िगर करें और बदलाव सब्सक्राइब करें। यह एक ही समय की लिखाइयों को आपस में मिलाता नहीं है। [टैब के बीच सिंक की गाइड](../guides/features/sync.md) देखें।

## स्टोरेज टाइप के हिसाब से भेजना {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

ब्राउज़र की वैल्यू ऐसे नेटिव अडैप्टर को न भेजें जो रजिस्टर नहीं हुआ, और लोकल स्टोरेज को साइन इन के मामले में सर्वर की जगह न मानें।

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर](../api/adapters/README.md)
- [कॉन्फ़िगरेशन गाइड](../configuration.md)
