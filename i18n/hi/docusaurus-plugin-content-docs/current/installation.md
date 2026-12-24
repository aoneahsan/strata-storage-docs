---
title: "Strata Storage इंस्टॉल करें"
sidebar_position: 2
topics: [installation, capacitor]
description: "Strata Storage 5.0.0 को Node 24.13 या नए के साथ इंस्टॉल करें, ब्राउज़र में लिखकर जाँचें, फिर ज़रूरत हो तो फ़्रेमवर्क, Capacitor अडैप्टर या Firebase जोड़ें।"
---

# इंस्टॉलेशन

Strata Storage 5.0.0 को टूलचेन में Node 24.13 या नया चाहिए और यह ESM में आता है। कोर पैकेज की कोई रनटाइम डिपेंडेंसी नहीं है। फ़्रेमवर्क, Firebase और Capacitor वाले हिस्से वैकल्पिक सब-पाथ इंपोर्ट हैं, जिनकी अपनी peer dependency होती हैं। नेटिव प्लगइन Capacitor 9 के लिए है। देखभाल 5.x की होती है: 4.x और उससे पुराने वर्शन की अब कोई रिलीज़ नहीं आएगी। 4.x से आ रहे हों, तो पहले [माइग्रेशन गाइड](./migration.md#from-4x-to-50) पढ़ें।

## पैकेज जोड़ें {#add-the-package}

```bash
yarn add strata-storage
```

कोई और पैकेज मैनेजर हो, तो उसकी पैकेज जोड़ने वाली आम कमांड चलाएँ। ब्राउज़र के लिए कोर एंट्री पॉइंट `strata-storage` है।

## ब्राउज़र में लिखकर जाँचें {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` मानक वेब अडैप्टर रजिस्टर करता है और पहले इस्तेमाल पर शुरू होता है। memory वाली जाँच ब्राउज़र के पेज में टिकाऊ स्टोरेज माँगे बिना चलती है। इसके बाद [क्विक स्टार्ट](./quick-start.md) उसी अडैप्टर के साथ चलाएँ जो आपके ऐप में होगा।

## फ़्रेमवर्क वाला हिस्सा ज़रूरत हो तभी जोड़ें {#add-a-framework-binding-only-when-needed}

पैकेज `strata-storage/react`, `strata-storage/vue` और `strata-storage/angular` एक्सपोर्ट करता है। अपने ऐप में उस फ़्रेमवर्क की peer dependency इंस्टॉल करें और उसके [उदाहरण](./examples/README.md) पर चलें। `defineStorage()` की सादी कॉल को फ़्रेमवर्क का कोई Provider या प्लगइन नहीं चाहिए।

## Capacitor अडैप्टर सिर्फ़ Capacitor ऐप में जोड़ें {#add-capacitor-adapters-only-in-a-capacitor-app}

वैकल्पिक peer dependency `@capacitor/core` अपने ऐप के पैकेज मैनेजर से इंस्टॉल करें और पैकेज इंस्टॉल करने के बाद नेटिव प्रोजेक्ट सिंक करें। नेटिव स्टोरेज चुनने से पहले अडैप्टर रजिस्टर करें:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

इस कोड को चलता हुआ Capacitor iOS या Android ऐप चाहिए। ब्राउज़र के टैब में रजिस्टर करने वाला फ़ंक्शन नेटिव अडैप्टर जोड़े बिना लौट आता है। [डिवाइस पर जाँच के चरण](./guides/platforms/device-verification.md) पूरे करें, ऐप दोबारा शुरू करके पढ़ना भी। Secure अडैप्टर प्लैटफ़ॉर्म का स्टोरेज इस्तेमाल करता है, पर बायोमेट्रिक के संदेश का विकल्प नहीं देता; सिर्फ़ इस पैकेज के लिए Face ID के इस्तेमाल वाला टेक्स्ट न जोड़ें।

## Firebase, अगर चाहिए {#optional-firebase-integration}

`firebase` peer dependency तभी इंस्टॉल करें जब आपका ऐप [Firebase वाला हिस्सा](./guides/platforms/firebase.md) इस्तेमाल करता हो। उसका सेटअप और साइन इन आपके ऐप की ज़िम्मेदारी है। कोर पैकेज में न होस्ट किया हुआ अकाउंट है, न डिवाइस के बीच अपने आप सिंक।

## एन्क्रिप्शन के पासवर्ड {#encryption-passwords}

एन्क्रिप्शन का पासवर्ड ब्राउज़र की `.env` फ़ाइल या कंपाइल हुए कॉन्फ़िगरेशन में न रखें: बिल्ड टूल उसे सार्वजनिक JavaScript में डाल सकते हैं। एन्क्रिप्ट की हुई लिखाई के लिए एन्क्रिप्शन चालू इंस्टेंस **और** पासवर्ड, दोनों चाहिए; पासवर्ड यूज़र से या रनटाइम के किसी और सही रास्ते से आए। सही विकल्प और रिकवरी पर असर [एन्क्रिप्शन गाइड](./guides/features/encryption.md) में हैं। सर्वर की गुप्त जानकारी सिर्फ़ सर्वर पर रहनी चाहिए।

## समस्या सुलझाना {#troubleshooting}

- “No available storage adapters” का मतलब आम तौर पर यह है कि ख़ुद बनाए `new Strata()` इंस्टेंस में कोई अडैप्टर रजिस्टर नहीं है। ब्राउज़र के मानक सेट के लिए `defineStorage()` इस्तेमाल करें, या अडैप्टर ख़ुद रजिस्टर करें।
- नेटिव अडैप्टर ब्राउज़र के आम पेज से नहीं चुना जा सकता। Capacitor में रजिस्टर होना और डिवाइस का रनटाइम जाँचें।
- एन्क्रिप्ट की हुई लिखाई पासवर्ड न होने पर एरर दे, तो पासवर्ड ऐप के रास्ते से दें; एरर को दबाएँ नहीं और बंडल में तय पासवर्ड न डालें।

एरर के बाक़ी रास्ते [समस्या सुलझाना](./reference/troubleshooting.md) में देखें।
