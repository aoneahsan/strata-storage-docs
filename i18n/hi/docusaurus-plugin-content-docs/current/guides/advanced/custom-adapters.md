---
title: "अपना अडैप्टर रजिस्टर करना"
topics: [adapters, advanced]
description: "Strata Storage का अपना अडैप्टर लिखें: पहली कॉल से पहले उसे इंस्टेंस पर रजिस्टर करें, StorageAdapter के नियम पूरे करें, और रिलीज़ से पहले जाँचें।"
---

# कस्टम स्टोरेज अडैप्टर गाइड

`Strata.registerAdapter()` ऐसा ऑब्जेक्ट लेता है जो `StorageAdapter` के नियम पूरे करता हो। क्लास का कंस्ट्रक्टर कोई अडैप्टर रजिस्टर **नहीं** करता, इसलिए पहले काम से पहले रजिस्टर ख़ुद करना होगा।

## ख़ुद रजिस्टर करना {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

शुरू होने के बाद कोई और अडैप्टर रजिस्टर करें, तो उसे जोड़ने और डिफ़ॉल्ट का चुनाव ताज़ा करने के लिए `await storage.refreshAdapters()` कॉल करें।

## अडैप्टर के नियम {#adapter-contract}

`BaseAdapter` में `clear`, `has`, क्वेरी, बदलाव पर नज़र, TTL और शुरू-बंद होने का आम व्यवहार पहले से है। सबक्लास को `name`, `capabilities`, `isAvailable`, `initialize`, `get`, `set`, `remove` और `keys` देने होते हैं। `get()` और `set()` पूरा `StorageValue<T>` रैपर लेते-देते हैं, जिसमें टाइमस्टैंप और वैकल्पिक समय-सीमा, टैग और मेटाडेटा होते हैं; सिर्फ़ सीधी वैल्यू से नियम पूरा नहीं होता।

प्रकाशित `StorageType` साथ आने वाले अडैप्टर के नामों का तय union है। `'redis'` जैसा कोई नया नाम मौजूदा सार्वजनिक `StorageType` और `StorageOptions.storage` की परिभाषाओं में **टाइप के हिसाब से सुरक्षित नहीं** है। उसे cast करके union में न डालें और यह न जताएँ कि उसका सपोर्ट है। नए नाम वाला अडैप्टर चाहिए, तो पहले पैकेज के टाइप और रनटाइम के नियम बढ़ाएँ; यह गाइड उन्हीं नामों को रजिस्टर करना बताती है जो पैकेज अभी लेता है।

## जाँच {#validation}

अडैप्टर को नए `Strata` पर रजिस्टर करें, `set` → `get` → `remove` → `get` चलाएँ, फिर `keys`, `clear`, TTL और `close` जाँचें। उपलब्धता और टिके रहने की जाँच उसी प्लैटफ़ॉर्म पर करें जहाँ अडैप्टर चलेगा। साथ आने वाले नाम [अडैप्टर के रेफ़रेंस](../../api/adapters/README.md) में हैं।
