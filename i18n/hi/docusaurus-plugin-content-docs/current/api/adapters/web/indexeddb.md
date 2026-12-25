---
description: "Strata Storage के indexedDB अडैप्टर से बड़ी, संरचित वैल्यू ब्राउज़र के IndexedDB में रखें: सेटअप, इसमें चलने वाले की/वैल्यू के काम और सीमाएँ।"
---

# IndexedDB अडैप्टर

संरचित की/वैल्यू डेटा ब्राउज़र के IndexedDB डेटाबेस में रखें।

## सेटअप {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` में `dbName` और `version` दिए जा सकते हैं। स्टोर की बनावट अडैप्टर ख़ुद संभालता है। इसमें अपना object-store स्कीमा, अपग्रेड का कॉलबैक या `onBlocked` कॉलबैक नहीं दिया जा सकता।

## की/वैल्यू के काम {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

`Strata` इंस्टेंस में `transaction()` मेथड नहीं है। एक के बाद एक की गई `set()` कॉल मिलकर एक अटूट समूह नहीं बनातीं। कई रिकॉर्ड एक साथ बदलने, अपने इंडेक्स बनाने या रुके हुए अपग्रेड के इवेंट के लिए ब्राउज़र का IndexedDB API सीधे इस्तेमाल करें।

IndexedDB का कोटा और टिकाऊ स्टोरेज का फ़ैसला ब्राउज़र के हाथ में है। जहाँ सपोर्ट हो, वहाँ ऐप `navigator.storage.estimate()` से हालत देख सकते हैं और `navigator.storage.persist()` से टिकाऊ स्टोरेज माँग सकते हैं।

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर](../README.md)
- [क्वेरी गाइड](../../../guides/features/queries.md)
- [कई स्टोरेज के उदाहरण](../../../examples/multi-storage.md)
