---
title: "फ़ॉर्म का ड्राफ़्ट बनाए रखना"
topics: [examples, forms]
description: "Strata Storage से फ़ॉर्म का छोटा ड्राफ़्ट सहेजें, वापस लाएँ और छोड़ें, सहेजने का समय तय करें, और पासवर्ड व भुगतान की जानकारी ब्राउज़र के ड्राफ़्ट से बाहर रखें।"
---

# फ़ॉर्म का ड्राफ़्ट बनाए रखना

लोकल ड्राफ़्ट रीलोड के बाद टेक्स्ट के छोटे फ़ील्ड वापस ला सकता है। इससे फ़ॉर्म जमा नहीं होता और फ़ाइलें सर्वर पर नहीं सहेजी जातीं। पासवर्ड, भुगतान की जानकारी और दूसरे संवेदनशील फ़ील्ड ब्राउज़र के ड्राफ़्ट में न रखें।

- [ड्राफ़्ट के काम](#draft)
- [सहेजने का समय तय करना](#schedule)
- [रिकवरी की हद](#boundary)

<a id="draft"></a>
## 📝 ड्राफ़्ट के काम {#draft}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'profile-form' });
const draftOptions = { storage: 'localStorage' as const };

type Fields = { displayName: string; bio: string };
type Draft = { fields: Fields; updatedAt: number };

async function saveDraft(fields: Fields): Promise<void> {
  await storage.set('draft', {
    fields,
    updatedAt: Date.now(),
  } satisfies Draft, draftOptions);
}

async function loadDraft(): Promise<Draft | null> {
  return storage.get<Draft>('draft', draftOptions);
}

async function discardDraft(): Promise<void> {
  await storage.remove('draft', draftOptions);
}
```

फ़ॉर्म के फ़ील्ड भरने से पहले `loadDraft()` कॉल करें। `null` का मतलब है कि कोई ड्राफ़्ट सहेजा हुआ नहीं है। यूज़र को ड्राफ़्ट सहेजे जाने की बात बताने से पहले `saveDraft()` के पूरा होने का इंतज़ार करें।

<a id="schedule"></a>
## ⏱️ सहेजने का समय तय करना {#schedule}

```typescript
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<void> = Promise.resolve();

function scheduleDraftSave(
  fields: Fields,
  onFailure: (error: unknown) => void,
): void {
  clearTimeout(saveTimer);
  const snapshot = { ...fields };
  saveTimer = setTimeout(() => {
    writes = writes.then(() => saveDraft(snapshot)).catch(onFailure);
  }, 500);
}

function stopDraftAutoSave(): void {
  clearTimeout(saveTimer);
}
```

कोई फ़ील्ड बदलने पर `scheduleDraftSave()` और फ़ॉर्म बंद होने पर `stopDraftAutoSave()` कॉल करें। कतार वाला Promise लिखाइयों को एक के बाद एक चलाता है, ताकि पुरानी लिखाई नई के बाद पूरी न हो। लिखाई फिर भी विफल हो सकती है; ऐसे में सफल बताने के बजाय फ़ॉर्म दिखता रहने दें और दोबारा कोशिश का विकल्प दें।

<a id="boundary"></a>
## ⚠️ रिकवरी की हद {#boundary}

`localStorage` का कोटा और उपलब्धता ब्राउज़र के हिसाब से बदलते हैं। रीलोड के बाद और विफल लिखाई के बाद ड्राफ़्ट वापस आता है या नहीं, यह जाँचें। फ़ॉर्म जमा होने की पुष्टि आपका सर्वर करता है, और फ़ाइल अपलोड के लिए सर्वर की दी हुई अपलोड ID और दोबारा कोशिश का अपना तरीक़ा चाहिए; सिर्फ़ सहेजे हुए प्रतिशत से बाइट वहीं से आगे नहीं भेजे जा सकते।
