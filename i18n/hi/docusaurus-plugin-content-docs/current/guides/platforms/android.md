---
title: "Android प्लैटफ़ॉर्म गाइड"
topics: [android, capacitor]
description: "Android पर Strata Storage: Capacitor प्लगइन इंस्टॉल और सेट करें, preferences, secure, sqlite और filesystem में से चुनें, और डिवाइस पर पढ़कर जाँचें।"
---

# Android प्लैटफ़ॉर्म गाइड

Strata Storage का Capacitor प्लगइन Android पर `preferences` (SharedPreferences), `secure` (एन्क्रिप्ट की हुई प्राथमिकताएँ), `sqlite` और `filesystem` अडैप्टर देता है।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x, Capacitor 9 के लिए है। इसकी Android लाइब्रेरी API 37 पर कंपाइल होती है और इसे API 26 या नया चाहिए। `secure` अडैप्टर AES-256-GCM से एन्क्रिप्ट करता है और कुंजियाँ Android Keystore में रहती हैं; 4.x की लिखी वैल्यू पहली बार पढ़े जाने पर नई फ़ाइल में चली जाती हैं। लाइब्रेरी अपने साथ R8 के नियम देती है। target SDK आपका ऐप चुनता है; रिलीज़ से पहले मिला हुआ (merged) कॉन्फ़िगरेशन देख लें।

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
await storage.set('token', token, { storage: 'secure' });
```

नेटिव अडैप्टर के लिए चलता हुआ Capacitor Android ऐप चाहिए। Filesystem अडैप्टर ऐप का अंदरूनी फ़ोल्डर इस्तेमाल करता है, इसलिए इस API को बाहरी स्टोरेज की बड़ी अनुमतियाँ नहीं चाहिए। इन कामों के लिए `MANAGE_EXTERNAL_STORAGE` या पुरानी पढ़ने/लिखने वाली अनुमतियाँ न जोड़ें।

## स्टोरेज के विकल्प {#storage-choices}

| अडैप्टर | किस काम के लिए | सीमा |
|---|---|---|
| `preferences` | ऐप की छोटी सेटिंग | एन्क्रिप्ट नहीं होता |
| `secure` | संवेदनशील की-वैल्यू डेटा | `StorageOptions` में बायोमेट्रिक के संदेश का विकल्प नहीं |
| `sqlite` | बनावट वाला बड़ा की-वैल्यू डेटा | ऊपर के स्तर के `Strata` में एक साथ पूरा होने वाला `transaction()` API नहीं |
| `filesystem` | हर की के लिए फ़ाइल में रखी एक JSON वैल्यू | हर कॉल पर फ़ोल्डर चुनने का विकल्प नहीं |

कॉन्फ़िगरेशन के `adapters.preferences` और `adapters.secure` फ़ील्ड बूलियन हैं। `directory`, `allowBackup`, `keyAlias` और `userAuthenticationRequired` जैसे हर कॉल के विकल्प सार्वजनिक TypeScript API में नहीं हैं। Android के बैकअप का नियम Strata के `set()` विकल्प से नहीं, अपने ऐप के नेटिव कॉन्फ़िगरेशन में तय करें।

## जाँच {#verification}

पैकेज सिंक करने के बाद [नेटिव डिवाइस की जाँच सूची](./device-verification.md) चलाएँ। डिवाइस या एम्युलेटर पर पढ़ना/लिखना, force-stop के बाद डेटा का टिकना, SQLite का अलगाव और फ़ाइल वाले काम जाँचें। वेब ब्राउज़र से नेटिव ब्रिज की जाँच नहीं होती।

## यह भी देखें {#see-also}

- [Capacitor गाइड](./capacitor.md)
- [SQLite अडैप्टर](../../api/adapters/capacitor/sqlite.md)
- [Secure अडैप्टर](../../api/adapters/capacitor/secure.md)
