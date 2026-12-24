---
title: "Strata Storage माइग्रेशन गाइड"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Strata Storage के मौजूदा सेटअप पर आएँ: वेब पर defineStorage(), Capacitor अडैप्टर को ख़ुद रजिस्टर करना, पुरानी कीज़ का क्या होता है, और जाँचने का तरीक़ा।"
---

# Strata Storage माइग्रेशन गाइड

मुख्य पैकेज `Strata` क्लास एक्सपोर्ट करता है, पर `new Strata()` में शुरू में **कोई अडैप्टर रजिस्टर नहीं** होता। वेब के मानक सेट के लिए `defineStorage()` इस्तेमाल करें, या स्टोरेज के मेथड कॉल करने से पहले अडैप्टर ख़ुद रजिस्टर करें। नेटिव अडैप्टर `strata-storage/capacitor` एंट्री पॉइंट में हैं।

## 4.x से 5.0 {#from-4x-to-50}

**4.x बंद हो चुका है और उसकी अब कोई रिलीज़ नहीं आएगी।** 5.x इस्तेमाल करें।

**रीड विफल हो, तो एरर आता है।** चारों नेटिव स्टोर, `localStorage`, `sessionStorage` और Cache API पर `get()` पहले दोनों स्थितियों में `null` देता था: कुछ स्टोर न होने पर भी और रीड विफल होने पर भी। अब विफलता नए `StorageReadError` (`code: 'STORAGE_READ_FAILED'`) से रिजेक्ट होती है; `null` का मतलब है कि कुछ स्टोर नहीं है। आपका ऐप `null` को "साइन आउट" मानता हो, तो अब बंद पड़े की-स्टोर की वजह से लोग साइन आउट नहीं होंगे।

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` अब कभी बिना एन्क्रिप्शन वाले स्टोर पर नहीं जाता।** `defaultStorages: ['secure', 'localStorage']` हो और नेटिव अडैप्टर रजिस्टर न हों, तो 4.x वैल्यू `localStorage` में लिख देता था। 5.0 एरर देता है। इसे सिर्फ़ ब्राउज़र में होने देना हो, तो `allowInsecureFallback: 'web'` रखें, और हर जगह होने देना हो, तो `true`। सूची का कोई और स्टोर रजिस्टर न हो, तो वह अब भी छोड़ दिया जाता है और कंसोल में एक चेतावनी आती है।

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**बना-बनाया `storage` अब `strata-storage/default` में है,** `ensureInitialized` और डिफ़ॉल्ट एक्सपोर्ट के साथ। `strata-storage` इंपोर्ट करने से अब इंस्टेंस नहीं बनता। उससे एक छोटा एक्सपोर्ट लेने का ख़र्च gzip के बाद अब 0.3 kB है, पहले 20.4 kB था। `defineStorage()` कॉल करने वाले ऐप में वेब अडैप्टर अब भी आते हैं, और वह 0.9 kB बढ़ता है।

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` अब `@capacitor/core` को ख़ुद इंपोर्ट करता है।** पहले वह प्लगइन को `window.Capacitor` पर ढूँढता था, जो तभी चलता है जब ऐप `@capacitor/core` लोड कर चुका हो। उससे पहले हर नेटिव स्टोर ख़ुद को अनुपलब्ध बताता था, और फिर वैसा ही रहता था।

**प्लगइन के ब्राउज़र वाले रूप में अब `secure` नहीं है।** वह ये वैल्यू सादे IndexedDB में रखता था।

**Android का एन्क्रिप्शन अब Android Keystore में रखी कुंजियाँ इस्तेमाल करता है** (एंट्री के लिए AES-256-GCM, उनके नामों के लिए HMAC-SHA256), Jetpack के पुराने पड़ चुके `EncryptedSharedPreferences` की जगह। 4.x की लिखी वैल्यू पहली बार पढ़े जाने पर नई फ़ाइल में जाती हैं; पुरानी कॉपी तभी हटती है जब नई डिस्क पर आ चुकी हो। Gradle की deprecation वाली सूचना अब नहीं आती। आपका अपना नेटिव कोड पुरानी फ़ाइल सीधे खोलता हो, तो वे वैल्यू अब Strata से पढ़ें।

## वेब सेटअप {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

यह फ़ंक्शन वेब अडैप्टर रजिस्टर करता है और पहले काम पर शुरू होता है। `initialize()` ख़ुद कॉल करना वैकल्पिक है। `new Strata()` से ख़ुद बनाए इंस्टेंस में इस्तेमाल से पहले `registerWebAdapters(storage)` या `storage.registerAdapter(...)` कॉल करना ज़रूरी है।

## Capacitor सेटअप {#capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

`registerCapacitorAdapters()` नेटिव Capacitor प्लैटफ़ॉर्म पर Preferences, SQLite, Secure और Filesystem रजिस्टर करता है, फिर इंस्टेंस ताज़ा करता है। ब्राउज़र में वह कोई नेटिव अडैप्टर रजिस्टर नहीं करता। इसे पैकेज की जड़ से नहीं, Capacitor वाले सब-पाथ से इंपोर्ट करें।

## मौजूदा कीज़ {#existing-keys}

वेब के `localStorage` और `sessionStorage` अडैप्टर अब असली की पर `strata:` प्रीफ़िक्स लगाकर लिखते हैं। लाइब्रेरी अपने ही पुराने, बिना प्रीफ़िक्स वाले रैपर पढ़ते समय ले सकती है। Strata लोड होने से पहले कोई बाहरी स्क्रिप्ट असली की सीधे पढ़ती हो, तो `keyPrefix: false` कॉन्फ़िगर करें और अपग्रेड से पहले उस स्क्रिप्ट को जाँचें; कीज़ किसकी हैं, इसकी जाँच [कॉन्फ़िगरेशन](./configuration.md#key-ownership) में समझाई गई है।

## माइग्रेशन जाँचें {#verify-the-migration}

1. पैकेज के मौजूदा एक्सपोर्ट से बिल्ड करें और देखें कि ख़ुद बनाए हर `new Strata()` इंस्टेंस में अडैप्टर रजिस्टर हैं।
2. अपग्रेड से पहले की कोई जानी-पहचानी की पढ़ें, नई वैल्यू लिखें, रीलोड करें और वापस पढ़ें।
3. iOS और Android पर नेटिव प्रोजेक्ट सिंक करें और [डिवाइस पर जाँच की गाइड](./guides/platforms/device-verification.md) पर चलें। ब्राउज़र के टेस्ट से यह साबित नहीं होता कि नेटिव में डेटा टिकता है।
