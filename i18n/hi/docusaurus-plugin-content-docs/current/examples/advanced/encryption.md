---
description: "Strata Storage में एन्क्रिप्शन के उदाहरण: इंस्टेंस पर AES-GCM चालू करें, सिर्फ़ ज़रूरी कीज़ एन्क्रिप्ट करें, पासवर्ड रनटाइम पर संभालें, और अच्छे तरीक़े।"
---

# एन्क्रिप्शन के उन्नत उदाहरण

Strata का एन्क्रिप्शन मैनेजर तभी चलता है जब इंस्टेंस में `encryption.enabled: true` हो। जिस इंस्टेंस में यह कॉन्फ़िगरेशन न हो, उस पर `encrypt: true` देने से एन्क्रिप्शन चालू नहीं होता। इन उदाहरणों में एसिंक्रोनस API है और पासवर्ड कॉल करने वाला ऐप देता है।

## बुनियादी एन्क्रिप्शन {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

असली पासवर्ड न सोर्स कोड में रखें, न एन्क्रिप्ट किए डेटा के पास सहेजें।

## कॉन्फ़िगरेशन के विकल्प {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

पैकेज हर एन्क्रिप्ट की हुई लिखाई के लिए नया सॉल्ट और IV बनाता है। `keySize` और सीधे लिखा `salt` कॉन्फ़िगरेशन के विकल्प नहीं हैं। बाद में पढ़ने के लिए वही यूज़र पासवर्ड रखें; डिक्रिप्ट करने के लिए ज़रूरी सॉल्ट और इटरेशन की संख्या हर रिकॉर्ड में साथ रहती है।

## प्लैटफ़ॉर्म के हिसाब से एन्क्रिप्शन {#platform-specific-encryption}

Web Crypto एन्क्रिप्शन कॉन्फ़िगर किए Strata इंस्टेंस से चलता है। Capacitor ऐप चाहे तो रजिस्टर करने के बाद इसकी जगह नेटिव `secure` अडैप्टर इस्तेमाल कर सकता है:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

नेटिव व्यवहार की जाँच iOS और Android डिवाइस पर करनी होगी। इस API में न बायोमेट्रिक का संदेश है, न हर कॉल के लिए Keychain की पहुँच की सेटिंग।

## चुनकर एन्क्रिप्ट करना {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

कॉन्फ़िगर किया इंस्टेंस डिफ़ॉल्ट रूप से हर लिखाई एन्क्रिप्ट करता है, इसलिए जान-बूझकर सादी रखी वैल्यू पर `encrypt: false` देना होगा।

## कुंजियाँ संभालना {#key-management}

एन्क्रिप्ट की हुई वैल्यू पढ़ने के लिए पासवर्ड फिर से देना होता है। ऐप उसे खो दे, तो Strata वह वैल्यू डिक्रिप्ट नहीं कर सकता। पासवर्ड वापस पाने का इंतज़ाम अकाउंट या यूज़र के अपने रास्ते में रखें; पैकेज पासवर्ड की कोई कॉपी सँभालकर नहीं रखता।

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## असली उदाहरण {#real-world-examples}

निजी ड्राफ़्ट के लिए ऐसा स्टोरेज चुनें जिसमें काफ़ी जगह हो, और काम की समय-सीमा रखें:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

लोकल एन्क्रिप्शन का विकल्प मौजूद है, सिर्फ़ इसलिए कार्ड नंबर या सर्वर के साइन इन की गुप्त जानकारी यहाँ न रखें। वे काम उसी सेवा के पास रहने दें जिसके वे हैं।

## अच्छे तरीक़े {#best-practices}

- पहली एन्क्रिप्ट की हुई लिखाई से पहले इंस्टेंस पर एन्क्रिप्शन चालू करें।
- एसिंक्रोनस API इस्तेमाल करें; सिंक्रोनस पढ़ना और लिखना एन्क्रिप्ट या डिक्रिप्ट नहीं कर सकता।
- पासवर्ड पैकेज के बाहर से दें और वहीं उसकी सुरक्षा करें।
- जिस-जिस प्लैटफ़ॉर्म पर चलाना है, वहाँ लिखकर वापस पढ़ने की जाँच करें।
- डिवाइस पर रहने वाली लॉगिन जानकारी के लिए नेटिव `secure` अडैप्टर तभी इस्तेमाल करें जब उसका नेटिव रास्ता जाँच लिया हो।

## यह भी देखें {#see-also}

- [एन्क्रिप्शन गाइड](../../guides/features/encryption.md)
- [एन्क्रिप्शन API](../../api/features/encryption.md)
- [एन्क्रिप्शन के बुनियादी उदाहरण](../encryption.md)
