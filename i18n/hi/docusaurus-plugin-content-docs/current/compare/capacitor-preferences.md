---
title: "@capacitor/preferences से माइग्रेट करें"
sidebar_label: "@capacitor/preferences से"
description: "Capacitor Preferences की कॉल की जगह Strata Storage का preferences अडैप्टर लगाएँ, वैल्यू को स्ट्रिंग बनाना छोड़ें, और मौजूदा कीज़ डिवाइस पर ही कॉपी करें।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# @capacitor/preferences से आना

`@capacitor/preferences` स्ट्रिंग वैल्यू को UserDefaults, SharedPreferences और वेब पर `localStorage` में रखता है। गिनी-चुनी स्ट्रिंग सेटिंग के लिए यह सबसे आसान है, और Capacitor की टीम इसे संभालती है। बदलना तब फ़ायदे का है जब प्राथमिकताएँ कई स्टोर में से एक रह जाएँ, या जब बार-बार का `JSON.stringify` खटकने लगे।

## `{ key }` में लपेटे बिना Preferences की कॉल {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` लौटाता है `{ value }` | `storage.get(key, { storage: 'preferences' })` वैल्यू लौटाता है |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` लौटाता है `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` सूची लौटाता है |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

वैल्यू का स्ट्रिंग होना ज़रूरी नहीं। ऑब्जेक्ट रखें, तो ऑब्जेक्ट ही वापस मिलता है।

## सेटअप और कॉपी {#setup-and-copy}

नेटिव अडैप्टर रनटाइम पर रजिस्टर होते हैं, और पैकेज इंस्टॉल करने के बाद उन्हें `npx cap sync` चाहिए। इसके बिना नेटिव मॉड्यूल आपके iOS और Android प्रोजेक्ट तक पहुँचता ही नहीं।

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

यह हर वैल्यू को वैसी ही स्ट्रिंग के रूप में कॉपी करता है जैसी वह थी। उसमें JSON रखा था, तो पहले उस पर `JSON.parse` चलाएँ, ताकि स्ट्रिंग बनाने की आदत नई जगह साथ न आए।

पुरानी और नई कीज़ को एक ही एंट्री न मानें, भले ही दोनों UserDefaults या SharedPreferences में पहुँचती हों। कॉपी करें, फिर वापस पढ़कर देखें।

## डिवाइस पर जाँचें {#check-it-on-a-device}

ब्राउज़र में चलाने से `localStorage` की जाँच होती है, नेटिव रास्ते की नहीं। पुराने डेटा वाला बिल्ड इंस्टॉल करें, उसे नए बिल्ड में अपडेट करें, और iOS व Android दोनों पर कॉपी की हुई कोई की पढ़ें ([डिवाइस पर जाँच](../guides/platforms/device-verification.md))। प्लगइन को बाद की किसी रिलीज़ में हटाएँ।

## Capacitor के डॉक्स क्या कहते हैं {#what-the-capacitor-docs-say}

Capacitor के डॉक्स पेज और npm रजिस्ट्री पर 24 दिसंबर 2026 को पढ़ा गया। उनमें IndexedDB, sessionStorage, cookies, URL, iOS Keychain या Android के सुरक्षित स्टोरेज की बात नहीं है, इसलिए वे पंक्तियाँ यहाँ नहीं हैं। [@capacitor/preferences को ख़ुद देखें](https://capacitorjs.com/docs/apis/preferences), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/capacitor-preferences) खोलें।

| स्टोर या क्षमता | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | आंशिक। PWA की तरह चलने पर फ़ॉलबैक के रूप में इस्तेमाल होता है, सीधे चुना नहीं जाता ([स्रोत](https://capacitorjs.com/docs/apis/preferences), 24 दिसंबर 2026) | हाँ |
| नेटिव प्राथमिकताएँ (UserDefaults / SharedPreferences) | हाँ ([स्रोत](https://capacitorjs.com/docs/apis/preferences), 24 दिसंबर 2026) | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | आंशिक। हर प्लैटफ़ॉर्म पर एक स्टोर के लिए एक API, सिर्फ़ स्ट्रिंग वैल्यू; पेज के मुताबिक यह लोकल डेटाबेस की तरह इस्तेमाल के लिए नहीं है ([स्रोत](https://capacitorjs.com/docs/apis/preferences), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ। @capacitor/core इसकी peer dependency है ([स्रोत](https://registry.npmjs.org/@capacitor/preferences/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | @capacitor/preferences | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 9.0.3 | 5.0.1 |
| बंडल का आकार | gzip के बाद 807 बाइट, मिनिफ़ाई 1,641, वर्शन 9.0.3, 24 दिसंबर 2026। सिर्फ़ JavaScript वाला हिस्सा; नेटिव कोड नहीं गिना गया | gzip के बाद 23,285 बाइट, मिनिफ़ाई 83,954, वर्शन 5.0.1, 25 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 1,887,294, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
