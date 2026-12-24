---
description: "नेटवर्क बंद रहने पर लिखाइयाँ Strata Storage से IndexedDB की कतार में रखें, फिर उन्हें ऐसी की के साथ दोबारा भेजें जिससे सर्वर हर लिखाई ठीक एक बार लागू करे।"
---

# ऑफ़लाइन सपोर्ट के उदाहरण

नेटवर्क न होने पर Strata लोकल ड्राफ़्ट रख सकता है। वह ड्राफ़्ट सर्वर तक कैसे पहुँचे, यह आपके ऐप को तय करना होता है: क्लाइंट कतार से लिखाई तभी हटाए जब सर्वर idempotency key स्वीकार करके HTTP का सफल स्टेटस लौटा दे।

## सीमित आकार की लिखाई कतार {#a-bounded-write-outbox}

ब्राउज़र का यह उदाहरण कतार की हर लिखाई को IndexedDB में उसकी अपनी की पर रखता है। दोबारा भेजते समय नई लिखाई जुड़े, तो मौजूदा कतार नहीं मिटती। `/api/notes` की जगह अपना एंडपॉइंट रखें, और सर्वर ऐसा बनाएँ कि दोहराई गई `Idempotency-Key` को वही एक काम माने।

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

type PendingNote = {
  id: string;
  title: string;
};

async function queueNote(title: string): Promise<string> {
  const id = crypto.randomUUID();
  await storage.set(`outbox:${id}`, { id, title } satisfies PendingNote, {
    storage: 'indexedDB',
  });
  return id;
}

async function replayNotes(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const note = await storage.get<PendingNote>(key, { storage: 'indexedDB' });
    if (!note) continue;

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': note.id,
        },
        body: JSON.stringify({ title: note.title }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the write for a later retry after a network error.
    }
  }
}

window.addEventListener('online', () => { void replayNotes(); });
```

`replayNotes()` को ऐप शुरू होने पर और वापस आने पर भी कॉल करें। `online` इवेंट सिर्फ़ यह बताता है कि कनेक्शन शायद है; रिक्वेस्ट फिर भी विफल हो सकती है। जो सर्वर `Idempotency-Key` से दोहराव नहीं हटाता, वह दोबारा कोशिश पर एक ही नोट कई बार बना सकता है, इसलिए सर्वर से यह पक्का किए बिना यह तरीक़ा न अपनाएँ। कतार की एक ही की दो टैब से एक साथ भेजी जा सकती हो, तो कई टैब की लिखाई में भी तालमेल चाहिए।

## service worker में जवाब का कैश {#service-worker-response-cache}

service worker ब्राउज़र के Cache API से HTTP जवाब कैश कर सकता है। Strata के Cache अडैप्टर को `window` चाहिए और वह service worker में नहीं चलता।

```javascript
// In a service worker, for same-origin GET requests you choose to cache.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' ||
      new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open('app-responses-v1');
    const cached = await cache.match(event.request);
    if (cached) return cached;

    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
```

कौन-से रूट कैश होंगे, यह सोच-समझकर चुनें। कैश किया जवाब पुराना हो सकता है, और इस उदाहरण में पुरानी एंट्री हटाने का कोई नियम नहीं है। Strata के डेटा के लिए ऐसा अडैप्टर लें जो ब्राउज़र के पेज के लिए ठीक हो, और रीलोड के बाद पढ़कर जाँचें।
