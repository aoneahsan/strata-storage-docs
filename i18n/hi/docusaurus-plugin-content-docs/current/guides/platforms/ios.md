---
title: "iOS प्लैटफ़ॉर्म गाइड"
topics: [ios, capacitor]
description: "iOS पर Strata Storage: Capacitor प्लगइन इंस्टॉल और सेट करें, UserDefaults, Keychain, SQLite और फ़ाइलों में से चुनें, और असली डिवाइस पर पढ़कर जाँचें।"
---

# iOS प्लैटफ़ॉर्म गाइड

Strata Storage का Capacitor प्लगइन iOS पर `preferences` (UserDefaults), `secure` (Keychain), `sqlite` और `filesystem` अडैप्टर देता है।

Strata Storage 5.x, Capacitor 9 और iOS 16 या नए के लिए है।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

## नेटिव सेटअप {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

यह फ़ंक्शन नेटिव अडैप्टर सिर्फ़ Capacitor ऐप के अंदर रजिस्टर करता है। पूरे ऐप में तैयार किया हुआ `storage` इंस्टेंस ही इस्तेमाल करें।

## स्टोरेज के विकल्प {#storage-choices}

| अडैप्टर | किस काम के लिए | सीमा |
|---|---|---|
| `preferences` | ऐप की छोटी सेटिंग | एन्क्रिप्ट नहीं होता; `StrataConfig` में iCloud सिंक का विकल्प नहीं |
| `secure` | संवेदनशील की-वैल्यू डेटा | `StorageOptions` में बायोमेट्रिक के संदेश या Keychain की पहुँच का विकल्प नहीं |
| `sqlite` | बनावट वाला बड़ा की-वैल्यू डेटा | ऊपर के स्तर के `Strata` में एक साथ पूरा होने वाला `transaction()` API नहीं |
| `filesystem` | फ़ाइल में रखी JSON वैल्यू | फ़ोल्डर नेटिव अडैप्टर का तय किया हुआ है |

Capacitor प्लगइन की परिभाषाओं में Keychain और UserDefaults के निचले स्तर के मेथड हैं, पर `Strata` के अडैप्टर विकल्पों में App Group, बायोमेट्रिक की शर्त, iCloud सिंक या हर कॉल का फ़ोल्डर नहीं मिलता। आपके ऐप को इनमें से कुछ चाहिए, तो अलग से जाँचा हुआ नेटिव कोड इस्तेमाल करें।

## जाँच {#verification}

सिम्युलेटर या डिवाइस पर [नेटिव डिवाइस की जाँच सूची](./device-verification.md) चलाएँ। ऐप को ज़बरदस्ती बंद करके फिर खोलें और वैल्यू देखें, फिर पक्का करें कि हर अडैप्टर कौन-सा नेटिव स्टोरेज इस्तेमाल कर रहा है। ब्राउज़र के टेस्ट से यह साबित नहीं हो सकता कि Keychain, UserDefaults, SQLite या फ़ाइल सिस्टम में डेटा टिकता है।

## यह भी देखें {#see-also}

- [Capacitor गाइड](./capacitor.md)
- [SQLite अडैप्टर](../../api/adapters/capacitor/sqlite.md)
- [Secure अडैप्टर](../../api/adapters/capacitor/secure.md)
