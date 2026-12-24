---
title: "लोकल कतार सिंक करना"
topics: [examples, sync]
description: "ब्राउज़र की लिखाइयाँ Strata Storage में कतार में रखें और ऐसे सर्वर को भेजें जो दोहराव संभाल ले। साइन इन और टकराव जैसी चीज़ें आपके बैकएंड को देखनी होंगी।"
---

# लोकल कतार सिंक करना

Strata Storage में बाक़ी पड़ी लिखाइयाँ रखी जा सकती हैं। यह सर्वर, टकराव सुलझाने का नियम या पहुँचने की गारंटी नहीं देता। आपके बैकएंड को रिक्वेस्ट जाँचनी होगी, यूज़र का अधिकार परखना होगा, और दोहराई गई ऑपरेशन ID को वही एक लिखाई मानना होगा।

- [कतार में रखना और दोबारा भेजना](#outbox)
- [रिकवरी की हद](#boundaries)

<a id="outbox"></a>
## 🔄 कतार में रखना और दोबारा भेजना {#outbox}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'draft-sync' });

type PendingDraft = {
  id: string;
  draftId: string;
  title: string;
};

async function queueDraft(draftId: string, title: string): Promise<string> {
  const id = crypto.randomUUID();
  const pending: PendingDraft = { id, draftId, title };
  await storage.set(`outbox:${id}`, pending, { storage: 'indexedDB' });
  return id;
}

async function replayDrafts(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const pending = await storage.get<PendingDraft>(key, {
      storage: 'indexedDB',
    });
    if (!pending) continue;

    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': pending.id,
        },
        body: JSON.stringify({
          draftId: pending.draftId,
          title: pending.title,
        }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep this write for the next retry.
    }
  }
}
```

`/api/drafts` की जगह आपका अपना, साइन इन वाला एंडपॉइंट होगा। उसे `Idempotency-Key` से दोहराव हटाना होगा और लिखाई स्वीकार करने के बाद ही 2xx लौटाना होगा; 4xx/5xx जवाब पर लोकल रिकॉर्ड कतार में ही रहता है। ऐप शुरू होने पर, वापस आने पर और कनेक्शन लौटने का इशारा मिलने पर `replayDrafts()` कॉल करें। `online` इवेंट बस इशारा है, इस बात का सबूत नहीं कि रिक्वेस्ट सफल होगी।

<a id="boundaries"></a>
## ⚠️ रिकवरी की हद {#boundaries}

हर ऑपरेशन की अपनी की है, इसलिए दोबारा भेजते समय पूरी कतार नहीं बदली जाती और बीच में जुड़ी लिखाइयाँ नहीं मिटतीं। फिर भी दो टैब एक ही की भेज सकते हैं, और सर्वर पर सफल होने के बाद, लोकल रिकॉर्ड हटने से पहले क्रैश हो सकता है। सर्वर दोहराव पहचानता हो, तो दोनों स्थितियाँ संभल जाती हैं। एक ही ड्राफ़्ट में एक साथ हुए बदलावों के लिए सर्वर पर रिवीज़न और टकराव का नियम तय करें; यह उदाहरण उन्हें नहीं सुलझाता।

`query()` डीकोड की हुई वैल्यू के फ़ील्ड मिलाता है, असली की के नाम या `value.*` पाथ नहीं। कतार ढूँढने के लिए `keys(/^outbox:/, { storage: 'indexedDB' })` इस्तेमाल करें, और अकाउंट के टोकन इस क्लाइंट स्टोर में नहीं, सर्वर वाले सेशन में रखें।
