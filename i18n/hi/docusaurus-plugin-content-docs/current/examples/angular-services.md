---
title: "Angular की स्टोरेज सर्विस"
topics: [examples, angular]
description: "एक Strata Storage इंस्टेंस को Angular सर्विस में रखें, जो छोटे ड्राफ़्ट localStorage में सहेजे; साथ में सब्सक्रिप्शन, बदलाव के इवेंट और उनकी सीमाएँ।"
---

# Angular की स्टोरेज सर्विस

एक Angular सर्विस Strata का इंस्टेंस अपने पास रखकर वे काम दे सकती है जो आपके कंपोनेंट को चाहिए। यह उदाहरण छोटे ड्राफ़्ट ब्राउज़र के `localStorage` में रखता है, जिसका अडैप्टर बदलाव के इवेंट भेजता है। इसमें साइन इन या सर्वर का साझा डेटाबेस नहीं है।

- [ड्राफ़्ट सर्विस](#service)
- [सब्सक्रिप्शन और सीमाएँ](#subscriptions)

<a id="service"></a>
## 🧩 ड्राफ़्ट सर्विस {#service}

```typescript
import { Injectable } from '@angular/core';
import { defineStorage, type StorageChange } from 'strata-storage';

type Draft = {
  title: string;
  status: 'open' | 'closed';
};

@Injectable({ providedIn: 'root' })
export class DraftStorageService {
  private readonly storage = defineStorage({
    namespace: 'angular-drafts',
    defaultStorages: ['localStorage'],
  });

  async save(id: string, draft: Draft): Promise<void> {
    await this.storage.set(`draft:${id}`, draft, { storage: 'localStorage' });
  }

  async load(id: string): Promise<Draft | null> {
    return this.storage.get<Draft>(`draft:${id}`, { storage: 'localStorage' });
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove(`draft:${id}`, { storage: 'localStorage' });
  }

  async listOpen(): Promise<Array<{ key: string; value: Draft }>> {
    return this.storage.query<Draft>({ status: 'open' }, {
      storage: 'localStorage',
    });
  }

  subscribe(onChange: (change: StorageChange) => void): () => void {
    return this.storage.subscribe(change => {
      if (change.key.startsWith('draft:')) onChange(change);
    }, { storage: 'localStorage' });
  }
}
```

`DraftStorageService` को कंपोनेंट में इंजेक्ट करें, उसके एसिंक्रोनस मेथड कॉल करें, और लिखते समय इंतज़ार या विफलता की स्थिति दिखाएँ। ड्राफ़्ट न हो, तो `load()` `null` लौटाता है। सर्विस सिर्फ़ सार्वजनिक मेथड इस्तेमाल करती है; वह किसी दूसरी क्लास के निजी `.storage` फ़ील्ड में हाथ नहीं डालती।

<a id="subscriptions"></a>
## 🔄 सब्सक्रिप्शन और सीमाएँ {#subscriptions}

`subscribe()` सब्सक्रिप्शन बंद करने का फ़ंक्शन लौटाता है। कॉलबैक रजिस्टर करने वाला कंपोनेंट हटते समय उसे कॉल करे। `localStorage` अडैप्टर लोकल लिखाई के इवेंट और दूसरे टैब से आए ब्राउज़र के स्टोरेज इवेंट भेजता है। `indexedDB` अडैप्टर बदलाव पर नज़र रखने की क्षमता नहीं बताता, इसलिए यह सब्सक्रिप्शन IndexedDB पर ले जाकर यह न मानें कि वह चलेगा।

`query()` डीकोड की हुई लोकल वैल्यू एक-एक करके देखता है। namespace सिर्फ़ ड्राफ़्ट के लिए रखें, या रिकॉर्ड अलग पहचानने के लिए वैल्यू में एक फ़ील्ड जोड़ें। बड़े डेटा पर क्वेरी और जोड़-गिनती अपने सर्वर को करने दें।
