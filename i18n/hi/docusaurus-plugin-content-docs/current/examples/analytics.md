---
title: "सहमति वाले एनालिटिक्स इवेंट की कतार"
topics: [examples, analytics]
description: "एनालिटिक्स इवेंट की छोटी कतार Strata Storage में तब तक रखें जब तक आपका सर्वर उन्हें ले न ले: इवेंट दर्ज करें, कतार दोबारा भेजें, फिर लोकल रिकॉर्ड देखें और साफ़ करें।"
---

# सहमति वाले एनालिटिक्स इवेंट की कतार

Strata Storage लोकल की/वैल्यू लेयर है, एनालिटिक्स की सेवा नहीं। इसमें इवेंट की एक छोटी कतार तब तक रखी जा सकती है जब तक आपका अपना एंडपॉइंट उन्हें स्वीकार न कर ले। इवेंट तभी जमा करें जब यूज़र से वह सहमति मिल चुकी हो जो आपके प्रोडक्ट के लिए ज़रूरी है, और संवेदनशील वैल्यू इवेंट के फ़ील्ड में न डालें।

- [इवेंट दर्ज करें](#record)
- [कतार दोबारा भेजें](#replay)
- [लोकल रिकॉर्ड देखें और साफ़ करें](#query)

<a id="record"></a>
## 📝 इवेंट दर्ज करें {#record}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'analytics-example' });

type PageEvent = {
  id: string;
  name: 'page_view';
  path: string;
  occurredAt: number;
};

async function trackPageView(hasConsent: boolean): Promise<void> {
  if (!hasConsent) return;

  const event: PageEvent = {
    id: crypto.randomUUID(),
    name: 'page_view',
    path: window.location.pathname,
    occurredAt: Date.now(),
  };
  await storage.set(`event:${event.id}`, event, {
    storage: 'indexedDB',
    ttl: 7 * 24 * 60 * 60 * 1000,
  });
}
```

इवेंट में सिर्फ़ पाथ रहता है, क्वेरी पैरामीटर वाला पूरा URL नहीं। 7 दिन का TTL लोकल कतार को बढ़ने से रोकता है; पहुँचने से पहले जिस इवेंट की समय-सीमा ख़त्म हो जाए, वह खो जाता है। कितने दिन रखना है, यह अपने प्रोडक्ट की गोपनीयता नीति और काम की ज़रूरत से तय करें।

<a id="replay"></a>
## 📤 कतार दोबारा भेजें {#replay}

```typescript
async function sendPendingEvents(): Promise<void> {
  const keys = await storage.keys(/^event:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const event = await storage.get<PageEvent>(key, { storage: 'indexedDB' });
    if (!event) continue;

    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': event.id,
        },
        body: JSON.stringify(event),
      });
      if (response.ok) await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the event for a later attempt.
    }
  }
}
```

`/api/analytics` आपका अपना एंडपॉइंट है। स्वीकार करने से पहले उसे इवेंट जाँचना, सहमति लागू करना और ऑपरेशन ID से दोहराव हटाना होगा। HTTP का विफल स्टेटस आने पर इवेंट कतार में ही रहता है। गिनती और चार्ट सर्वर पर बनाएँ; क्लाइंट पर लोकल इवेंट देखने से सभी यूज़र की तस्वीर नहीं बनती।

<a id="query"></a>
## 🔎 लोकल रिकॉर्ड देखें और साफ़ करें {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()`, `name` और `path` से मिलान कर पाता है, क्योंकि दोनों फ़ील्ड स्टोर की हुई वैल्यू में हैं। नतीजे में सिर्फ़ इसी ब्राउज़र के लोकल रिकॉर्ड होते हैं। आपका ऐप दूसरी सेवाओं को भी इवेंट भेजता हो, तो सहमति वापस लेने पर वे रास्ते भी बंद होने चाहिए।
