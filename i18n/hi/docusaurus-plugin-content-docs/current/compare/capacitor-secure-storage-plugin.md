---
title: "capacitor-secure-storage-plugin से"
sidebar_label: "capacitor-secure-storage-plugin से"
description: "SecureStoragePlugin की कॉल की जगह Strata Storage का secure अडैप्टर लगाएँ और गुप्त वैल्यू डिवाइस पर ही कॉपी करें। उस अडैप्टर की सीमाएँ भी यहाँ हैं।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# capacitor-secure-storage-plugin से आना

यह प्लगइन एक ही काम करता है: गुप्त स्ट्रिंग को Keychain और Keystore पर आधारित प्राथमिकताओं में रखना। आपका ऐप बस इतना ही स्टोर करता है, तो इसे रहने दें। तब बदलें जब सुरक्षित स्टोर के साथ और स्टोर भी हों और सबके लिए एक जैसी कॉल चाहिए।

## `{ value }` को खोलना {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` लौटाता है `{ value }` | `storage.get(key, { storage: 'secure' })` वैल्यू लौटाता है |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` लौटाता है `{ value }` | `storage.keys(undefined, { storage: 'secure' })` सूची लौटाता है |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

की न हो, तो यहाँ `get()` `null` लौटाता है। आपका कोड अगर प्लगइन का रिजेक्शन पकड़कर समझता है कि की नहीं है, तो वह जाँच बदल दें।

## डिवाइस पर कॉपी करें {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

कॉपी की जाँच करते समय इन वैल्यू को लॉग न करें। इंस्टॉल करने के बाद `npx cap sync` चलाएँ, नहीं तो नेटिव मॉड्यूल आपके प्रोजेक्ट तक नहीं पहुँचता।

## पहले ये सीमाएँ पढ़ लें {#limits-to-read-first}

`secure` अडैप्टर में Keychain की पहुँच की सेटिंग, बायोमेट्रिक की शर्त या पुष्टि का संदेश नहीं मिलता ([secure अडैप्टर](../api/adapters/capacitor/secure.md))। यह सिर्फ़ नेटिव भी है। ब्राउज़र में चलाने से इसकी जाँच नहीं होती, इसलिए [हर डिवाइस](../guides/platforms/device-verification.md) पर पढ़कर देखें, और उसके बाद ही, बाद की किसी रिलीज़ में, `SecureStoragePlugin.clear()` से प्लगइन की एंट्री हटाएँ।

## प्लगइन, उसके README के मुताबिक {#the-plugin-per-its-readme}

README और npm एंट्री से, 24 दिसंबर 2026। पाँच पंक्तियों में "जाँचे गए पेजों पर नहीं लिखा" है: प्लगइन के पेज उनका ज़िक्र नहीं करते, और इससे यह पता नहीं चलता कि वह ऐसा कर सकता है या नहीं। [capacitor-secure-storage-plugin को ख़ुद देखें](https://github.com/martinkasa/capacitor-secure-storage-plugin), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin) खोलें।

| स्टोर या क्षमता | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | आंशिक। वेब पर वैल्यू base64 में एन्कोड होकर localStorage में जाती हैं; README के मुताबिक ब्राउज़र में सुरक्षित स्टोरेज नहीं होता ([स्रोत](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| IndexedDB | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| sessionStorage | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| Cookies | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| स्टोर के रूप में URL पैरामीटर | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| iOS Keychain | हाँ ([स्रोत](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| Android का सुरक्षित स्टोरेज (Keystore पर आधारित) | हाँ ([स्रोत](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| नेटिव प्राथमिकताएँ (UserDefaults / SharedPreferences) | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | आंशिक। सिर्फ़ सुरक्षित स्टोर के लिए एक API, स्ट्रिंग वैल्यू ([स्रोत](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ। @capacitor/core इसकी peer dependency है ([स्रोत](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 0.15.0 | 5.0.1 |
| बंडल का आकार | gzip के बाद 657 बाइट, मिनिफ़ाई 1,424, वर्शन 0.15.0, 24 दिसंबर 2026। सिर्फ़ JavaScript वाला हिस्सा; नेटिव कोड नहीं गिना गया | gzip के बाद 23,285 बाइट, मिनिफ़ाई 83,954, वर्शन 5.0.1, 25 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 360,708, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
