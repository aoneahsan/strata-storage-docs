---
description: "Strata Storage का memory अडैप्टर वैल्यू JavaScript के Map में रखता है, जो रीलोड पर ख़ाली हो जाता है। प्रीव्यू, टेस्ट और सर्वर कोड के लिए; ज़रूरत हो तो सीमा तय करें।"
---

# Memory अडैप्टर

memory अडैप्टर वैल्यू को JavaScript के `Map` में रखता है। पेज या प्रोसेस रीलोड होने पर वे मिट जाती हैं। इसे ऐसे डेटा के लिए रखें जो दोबारा बन सके, और थोड़ी देर के प्रीव्यू और टेस्ट के लिए।

## इस्तेमाल करें {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` ब्राउज़र के मानक अडैप्टर के साथ memory को भी रजिस्टर करता है। `new Strata()` से ख़ुद बनाए इंस्टेंस में इस्तेमाल से पहले `MemoryAdapter` रजिस्टर करना होता है।

## सीमा तय करें {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` आपकी तय की हुई बाइट की सीमा है, न कि पहले से मिली जगह या मापी हुई क्षमता। इससे ज़्यादा लिखने पर एरर आता है; अडैप्टर पुरानी एंट्री नहीं हटाता। सीमा तय न हो, तो असल हद JavaScript की उपलब्ध हीप मेमोरी है।

## समय-सीमा और क्वेरी {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` डीकोड की हुई वैल्यू से मिलान करता है, Strata के अंदरूनी मेटाडेटा से नहीं। शर्त में फ़ील्ड के नाम आपकी स्टोर की हुई वैल्यू के फ़ील्ड हैं। ऑपरेटर [क्वेरी API](../../features/query.md) में देखें।

कीज़ का सिर्फ़ एक समूह हटाना हो, तो `clear` का कोई सपोर्ट किया हुआ फ़िल्टर इस्तेमाल करें:

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

अडैप्टर के स्तर पर मेमोरी से पढ़ना और लिखना सिंक्रोनस है, और Strata एसिंक्रोनस मेथड भी देता है। परफ़ॉर्मेंस वैल्यू के आकार और बाक़ी ऐप पर निर्भर है; कोई तय समय मानने के बजाय अपने असली काम को मापें।

## सीमाएँ {#limits}

- रीलोड या दोबारा शुरू करने पर अडैप्टर ख़ाली हो जाता है।
- अलग टैब या प्रोसेस का मेमोरी मैप भी अलग होता है।
- अडैप्टर में न एक साथ पूरे होने वाले ट्रांज़ैक्शन का API है, न अपने आप एंट्री हटाने का कोई नियम।
- वैल्यू को रीलोड के बाद भी रहना हो, तो टिकाऊ अडैप्टर इस्तेमाल करें।
