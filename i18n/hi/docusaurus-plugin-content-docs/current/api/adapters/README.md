---
description: "Strata Storage के अडैप्टर की तुलना: हर एक वैल्यू कहाँ रखता है, कौन-सा प्लैटफ़ॉर्म उन्हें पढ़ सकता है, और चुनने से पहले किन सीमाओं को जाँच लेना चाहिए।"
---

# स्टोरेज अडैप्टर

Strata Storage अलग-अलग स्टोरेज पर की/वैल्यू के वही काम देता है। वैल्यू कहाँ रहेगी और कौन-सा प्लैटफ़ॉर्म उसे पढ़ सकेगा, यह चुने गए अडैप्टर से तय होता है।

## अडैप्टर का नक्शा {#adapter-map}

| अडैप्टर | कहाँ चलता है | क्या स्टोर करता है | सेटअप |
|---|---|---|---|
| [Memory](./web/memory.md) | JavaScript रनटाइम | अस्थायी वैल्यू, जो रीलोड पर मिट जाती हैं | डिफ़ॉल्ट वेब सेट में शामिल |
| [LocalStorage](./web/localstorage.md) | ब्राउज़र का पेज | एक ऑरिजिन की टिकाऊ वैल्यू | डिफ़ॉल्ट वेब सेट में शामिल |
| [SessionStorage](./web/sessionstorage.md) | ब्राउज़र का पेज | एक टैब के सेशन की वैल्यू | डिफ़ॉल्ट वेब सेट में शामिल |
| [IndexedDB](./web/indexeddb.md) | ब्राउज़र का पेज | टिकाऊ की/वैल्यू डेटा | डिफ़ॉल्ट वेब सेट में शामिल |
| [Cookies](./web/cookies.md) | ब्राउज़र का पेज | ब्राउज़र cookie में छोटी वैल्यू | डिफ़ॉल्ट वेब सेट में शामिल |
| [Cache](./web/cache.md) | ब्राउज़र का पेज | JSON में बदला जा सकने वाला की/वैल्यू डेटा, जो Cache API में रहता है | डिफ़ॉल्ट वेब सेट में शामिल |
| [URL](./web/url.md) | ब्राउज़र का पेज | क्वेरी या hash में छोटी UI स्थिति, जिसे शेयर किया जा सके | `URLAdapter` को ख़ुद रजिस्टर करें |
| [Preferences](./capacitor/preferences.md) | Capacitor iOS/Android | नेटिव ऐप की प्राथमिकताएँ | Capacitor अडैप्टर रजिस्टर करें |
| [Secure](./capacitor/secure.md) | Capacitor iOS/Android | Keychain या Android Keystore एन्क्रिप्शन से गुज़री वैल्यू | Capacitor अडैप्टर रजिस्टर करें |
| [SQLite](./capacitor/sqlite.md) | Capacitor iOS/Android | नेटिव SQLite में की/वैल्यू डेटा | Capacitor अडैप्टर रजिस्टर करें |
| [Filesystem](./capacitor/filesystem.md) | Capacitor iOS/Android | हर की के लिए एक JSON फ़ाइल | Capacitor अडैप्टर रजिस्टर करें |

ब्राउज़र का कोटा, नेटिव स्टोरेज की सीमा और लगने वाला समय, ब्राउज़र, डिवाइस, डेटा के आकार और काम के हिसाब से बदलते हैं। यह टेबल किसी क्षमता या रफ़्तार का वादा नहीं करती। जिस-जिस प्लैटफ़ॉर्म पर रिलीज़ करें, वहाँ पढ़कर जाँचें; नेटिव अडैप्टर के लिए [डिवाइस पर जाँच](../../guides/platforms/device-verification.md) अब भी ज़रूरी है।

## अडैप्टर चुनें {#choose-an-adapter}

`defineStorage()` ब्राउज़र का मानक सेट रजिस्टर करता है और पहले काम पर शुरू होता है। `storage` विकल्प न दिया जाए, तो Strata कॉन्फ़िगर किए गए `defaultStorages` को क्रम से आज़माता है और पहला रजिस्टर किया हुआ, उपलब्ध अडैप्टर इस्तेमाल करता है। यह अडैप्टर को रफ़्तार, भरोसे या क्षमता के हिसाब से क्रम नहीं देता।

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

कोई ख़ास अडैप्टर चाहिए, तो उसका नाम दें। फ़ॉलबैक की सूची आपके चुने क्रम में आज़माई जाती है:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

`preferences`, `secure`, `sqlite` या `filesystem` चुनने से पहले नेटिव अडैप्टर रजिस्टर करें:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

नेटिव उदाहरण के लिए Capacitor रनटाइम और डिवाइस पर जाँच चाहिए। Secure अडैप्टर प्लैटफ़ॉर्म की सुविधाएँ इस्तेमाल करता है, पर Strata के सार्वजनिक विकल्प न बायोमेट्रिक पुष्टि माँगते हैं, न हार्डवेयर में रखी कुंजियों का वादा करते हैं। ब्राउज़र के टेस्ट को नेटिव व्यवहार का सबूत न मानें।

## क्षमता की हद {#capability-boundary}

Strata का API की/वैल्यू के काम देता है। इसके IndexedDB और SQLite अडैप्टर अपने नीचे के स्टोरेज सिस्टम इस्तेमाल करते हैं, पर `storage` से नेटिव डेटाबेस के ट्रांज़ैक्शन, इंडेक्स या सीधा SQL नहीं मिलता। इनकी ज़रूरत हो, तो प्लैटफ़ॉर्म का API सीधे इस्तेमाल करें। Cache अडैप्टर ऐसी वैल्यू रखता है जो JSON में बदली जा सकें, `Request`/`Response` ऑब्जेक्ट या service worker के रिक्वेस्ट कैश नहीं; उन कामों के लिए ब्राउज़र का Cache API सीधे इस्तेमाल करें।

अडैप्टर रजिस्टर होने के बाद `storage.getCapabilities(name)` उसकी बताई हुई क्षमताएँ लौटाता है। क्षमता के फ़्लैग अडैप्टर के इंटरफ़ेस के बारे में बताते हैं; वे रनटाइम पर उपलब्धता की जाँच या लिखकर वापस पढ़ने के टेस्ट की जगह नहीं लेते।

अपना अडैप्टर बनाने और रजिस्टर करने के लिए [कस्टम अडैप्टर गाइड](../../guides/advanced/custom-adapters.md) देखें। वैकल्पिक Firebase अडैप्टर के लिए [Firebase गाइड](../../guides/platforms/firebase.md) देखें, और सेटअप के बाद उन्हें नाम देकर चुनें।
