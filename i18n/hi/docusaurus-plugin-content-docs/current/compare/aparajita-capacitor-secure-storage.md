---
title: "@aparajita/capacitor-secure-storage से"
sidebar_label: "@aparajita/capacitor-secure-storage से"
description: "SecureStorage की कॉल की जगह Strata Storage का secure अडैप्टर लगाएँ और JSON वैल्यू कॉपी करें। साथ में: iCloud Keychain सिंक की वजह से कब वहीं रुकना बेहतर है।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# @aparajita/capacitor-secure-storage से आना

iCloud Keychain सिंक या हर एंट्री के लिए अलग Keychain पहुँच इस्तेमाल हो रही है, तो इसी प्लगइन पर रहें। Strata के `secure` अडैप्टर में दोनों नहीं हैं, और कॉपी करने से वे साथ नहीं आएँगी। इनकी ज़रूरत न हो, तो बदलना तब ठीक है जब आपका ऐप कई स्टोर में लिखता हो और सुरक्षित स्टोर उनमें से बस एक हो।

## सुरक्षित स्टोर की कॉल, स्टोर के नाम के साथ {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | हर कॉल पर `{ namespace }` |

दोनों JSON जैसा डेटा लेते हैं, इसलिए वैल्यू का रूप बदलने की ज़रूरत नहीं।

## डिवाइस पर कॉपी करें {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

पुराने प्लगइन में की का प्रीफ़िक्स या सिंक का विकल्प सेट था, तो इसे चलाने से पहले वही सेट करें: `keys()` सिर्फ़ मौजूदा प्रीफ़िक्स की कीज़ दिखाता है।

## वेब पर {#on-the-web}

प्लगइन का README प्रोडक्शन में इसे वेब पर इस्तेमाल न करने को कहता है। Strata का `secure` अडैप्टर भी सिर्फ़ नेटिव है। वेब बिल्ड के लिए ब्राउज़र का कोई स्टोर चुनें और [एन्क्रिप्शन](../guides/features/encryption.md) चालू करें। एन्क्रिप्शन को कहीं से पासवर्ड चाहिए, और बंडल के अंदर भेजा गया पासवर्ड किसी चीज़ की रक्षा नहीं करता। वह कहाँ से आएगा, यह डिज़ाइन का फ़ैसला आपको करना होगा।

बाद की किसी रिलीज़ में पुरानी एंट्री साफ़ करने से पहले, कॉपी की हुई वैल्यू [हर डिवाइस](../guides/platforms/device-verification.md) पर जाँच लें।

## README और npm एंट्री में क्या लिखा है {#what-the-readme-and-npm-entry-say}

24 दिसंबर 2026 को प्लगइन के README और उसकी npm एंट्री से मिलाया गया। जिस पंक्ति में "जाँचे गए पेजों पर नहीं लिखा" है, उसके बारे में उन पेजों पर न हाँ लिखा है, न ना। [@aparajita/capacitor-secure-storage को ख़ुद देखें](https://github.com/aparajita/capacitor-secure-storage), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage) खोलें।

| स्टोर या क्षमता | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | आंशिक। वेब पर डेटा बिना एन्क्रिप्शन के localStorage में रहता है, सिर्फ़ डीबगिंग के लिए; README प्रोडक्शन में इसे वेब पर इस्तेमाल न करने को कहता है ([स्रोत](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| IndexedDB | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| sessionStorage | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| Cookies | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| स्टोर के रूप में URL पैरामीटर | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| iOS Keychain | हाँ ([स्रोत](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| Android का सुरक्षित स्टोरेज (Keystore पर आधारित) | हाँ ([स्रोत](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| नेटिव प्राथमिकताएँ (UserDefaults / SharedPreferences) | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | आंशिक। सिर्फ़ सुरक्षित स्टोर के लिए एक API ([स्रोत](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ। 9.0.0 से @capacitor/core इसकी peer dependency है ([स्रोत](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 9.0.0 | 5.0.0 |
| बंडल का आकार | gzip के बाद 1,684 बाइट, मिनिफ़ाई 5,023, वर्शन 9.0.0, 24 दिसंबर 2026। सिर्फ़ JavaScript वाला हिस्सा; नेटिव कोड नहीं गिना गया | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 677,217, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
