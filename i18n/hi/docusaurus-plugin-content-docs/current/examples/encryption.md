---
description: "Strata Storage की वैल्यू Web Crypto से एन्क्रिप्ट करें: इंस्टेंस पर एन्क्रिप्शन चालू करें, पासवर्ड हर कॉल पर या इंस्टेंस पर दें, और सिर्फ़ ज़रूरी डेटा एन्क्रिप्ट करें।"
---

# एन्क्रिप्शन के उदाहरण

एन्क्रिप्ट की हुई वैल्यू के लिए Strata, Web Crypto इस्तेमाल करता है। एन्क्रिप्शन चालू करके इंस्टेंस बनाएँ, फिर पासवर्ड हर काम पर या इंस्टेंस पर दें। सादा `defineStorage()` इंस्टेंस एन्क्रिप्शन मैनेजर शुरू नहीं करता, भले ही बाद में `set()` को `encrypt: true` दिया जाए।

## बुनियादी एन्क्रिप्शन {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

वैल्यू डिक्रिप्ट करने के लिए पासवर्ड फिर से मौजूद होना चाहिए। उसे कोड में न लिखें और एन्क्रिप्ट किए डेटा के पास न सहेजें।

## पूरे इंस्टेंस पर एन्क्रिप्शन {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

कॉन्फ़िगर किया पासवर्ड उस इंस्टेंस के एन्क्रिप्शन वाले कामों पर लागू होता है। उसकी सुरक्षा कॉल करने वाले ऐप में करें।

## चुनकर एन्क्रिप्ट करना {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

पूरे इंस्टेंस पर एन्क्रिप्शन चालू हो, तो जान-बूझकर सादी रखी हर लिखाई पर `encrypt: false` दें।

## पासवर्ड संभालना {#password-management}

अनलॉक का चरण आपके ऐप का अपना होना चाहिए। जाँच वाली वैल्यू न मिले, तो उसे सफल अनलॉक न मानें। जैसे, पहली बार पासवर्ड सेट होने पर एक निशान वाली वैल्यू बनाएँ, फिर बाद के हर अनलॉक पर उसका होना ज़रूरी रखें:

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

इससे यह पता चलता है कि दिया गया पासवर्ड उस निशान को डिक्रिप्ट करता है या नहीं। यह लोकल उदाहरण है, अकाउंट में साइन इन का सिस्टम नहीं।

## पासवर्ड से कुंजी बनाना {#key-derivation}

Strata दिए गए पासवर्ड से PBKDF2 के ज़रिए एन्क्रिप्शन कुंजी बनाता है। `encryption` कॉन्फ़िगरेशन में `iterations`, `saltLength`, `keyLength` और `algorithm` चलते हैं। हर एन्क्रिप्ट की हुई लिखाई के लिए नया सॉल्ट बनता है, इसलिए ऐप को पासवर्ड का हैश ख़ुद बनाने की ज़रूरत नहीं।

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## फ़ाइल एन्क्रिप्ट करके रखना {#encrypted-file-storage}

`File` ब्राउज़र के चालू ऑब्जेक्ट के रूप में स्टोर नहीं होती। लिखने से पहले उसके बाइट को सीरियलाइज़ हो सकने वाली वैल्यू में बदलें, और आकार चुने गए अडैप्टर के कोटे के हिसाब से रखें:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## फ़ॉर्म का सुरक्षित डेटा {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

बाद में पढ़ने के लिए पासवर्ड उपलब्ध रखें, और यूज़र ड्राफ़्ट छोड़ दे, तो उसे हटा दें।

## यह भी देखें {#see-also}

- [एन्क्रिप्शन गाइड](../guides/features/encryption.md)
- [एन्क्रिप्शन API](../api/features/encryption.md)
