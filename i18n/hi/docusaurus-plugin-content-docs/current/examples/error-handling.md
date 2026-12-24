---
title: "स्टोरेज के एरर संभालना"
topics: [examples, errors]
description: "Strata Storage की विफलियाँ संभालें: विफल लिखाई पकड़ें, टिकाऊ अडैप्टर क्रम से आज़माएँ, और सार्वजनिक एरर क्लास से एन्क्रिप्शन के एरर के बाद संभलें।"
---

# स्टोरेज के एरर संभालना

की न हो, तो `get()` `null` लौटाता है। स्टोरेज का काम फिर भी रिजेक्ट हो सकता है: अडैप्टर उपलब्ध न हो, वैल्यू सही न हो, कोटा भर गया हो या एन्क्रिप्ट की हुई वैल्यू पढ़ी न जा सके। एरर वहाँ पकड़ें जहाँ आपका UI दोबारा कोशिश या रिकवरी का रास्ता दिखा सके।

- [विफल लिखाई संभालना](#write)
- [टिकाऊ अडैप्टर क्रम से आज़माना](#fallback)
- [एन्क्रिप्शन की विफलियाँ](#encryption)

<a id="write"></a>
## ⚠️ विफल लिखाई संभालना {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

पढ़ने पर `null` आना लिखाई का एरर नहीं है, और विफल लिखाई को सहेजा हुआ नहीं दिखाना चाहिए। ड्राफ़्ट सिर्फ़ मेमोरी में तभी रखें जब रीलोड पर उसका खो जाना मंज़ूर हो।

<a id="fallback"></a>
## 🗂️ टिकाऊ अडैप्टर क्रम से आज़माना {#fallback}

`storage` विकल्प में अडैप्टर उपलब्धता के हिसाब से लिखे जा सकते हैं, पर चुने जाने के बाद लिखाई विफल हो, तो अगले स्टोरेज पर दोबारा कोशिश का वादा नहीं है। विफल लिखाई संभालनी हो, तो हर अडैप्टर ख़ुद आज़माएँ:

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

बाद में उसी जगह से पढ़ना हो, तो लौटा हुआ अडैप्टर याद रखें। ब्राउज़र दोनों रास्ते रोक सकता है।

<a id="encryption"></a>
## 🔐 एन्क्रिप्शन की विफलियाँ {#encryption}

एन्क्रिप्ट की हुई वैल्यू पढ़ने के लिए यूज़र का दिया वही पासवर्ड चाहिए जो लिखते समय था। `encrypt: true` इस्तेमाल करने से पहले इंस्टेंस पर एन्क्रिप्शन कॉन्फ़िगर करें; [एन्क्रिप्शन गाइड](../guides/features/encryption.md) देखें। `EncryptionError` से आप पासवर्ड दोबारा माँग सकते हैं और यह मानने से बच जाते हैं कि वैल्यू है ही नहीं।

`StrataConfig.onError` नाम का कॉलबैक नहीं है, और की न मिलने पर `NotFoundError` नहीं आता। एरर की रिपोर्ट अपने catch ब्लॉक में जोड़ें, और वैल्यू या पासवर्ड लॉग न करें।
