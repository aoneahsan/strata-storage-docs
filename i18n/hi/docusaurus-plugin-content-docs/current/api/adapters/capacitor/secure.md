---
description: "Strata Storage के secure अडैप्टर से संवेदनशील वैल्यू iOS Keychain या Android Keystore एन्क्रिप्शन में रखें: सेटअप, कॉन्फ़िगरेशन और सीमाएँ।"
---

# Secure Storage अडैप्टर

Capacitor ऐप में Strata Storage के नेटिव secure अडैप्टर से संवेदनशील वैल्यू रखें।

## सेटअप {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

पहले नेटिव काम से पहले `registerCapacitorAdapters` को कॉल करें। ब्राउज़र में चलने पर यह कोई नेटिव अडैप्टर रजिस्टर नहीं करता।

## कॉन्फ़िगरेशन और सीमाएँ {#configuration-and-limits}

`StrataConfig.adapters.secure` एक बूलियन लेता है। हर काम के `StorageOptions` में `storage`, `ttl`, `encrypt` और Strata के बाक़ी आम विकल्प चलते हैं। इसमें Keychain की पहुँच की सेटिंग, बायोमेट्रिक की शर्त या पुष्टि का संदेश **नहीं** मिलता। बायोमेट्रिक पुष्टि वाले काम के लिए इस अडैप्टर पर निर्भर न रहें।

स्टोर की हुई वैल्यू को लॉगिन जानकारी की तरह संभालें: कीज़ को ऐप तक सीमित रखें, जहाँ ठीक लगे वहाँ छोटा TTL रखें, और साइन आउट पर उन्हें हटा दें। नेटिव व्यवहार और टिके रहने की जाँच iOS और Android डिवाइस पर करनी होगी; [डिवाइस पर जाँच की गाइड](../../../guides/platforms/device-verification.md) देखें।

## यह भी देखें {#see-also}

- [Capacitor प्लैटफ़ॉर्म गाइड](../../../guides/platforms/capacitor.md)
- [एन्क्रिप्शन गाइड](../../../guides/features/encryption.md)
