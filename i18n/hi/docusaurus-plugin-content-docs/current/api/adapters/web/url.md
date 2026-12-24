---
title: "शेयर की जा सकने वाली UI स्थिति के लिए URL अडैप्टर"
sidebar_label: "URL अडैप्टर"
description: "Strata Storage के url अडैप्टर से शेयर की जा सकने वाली UI स्थिति पेज के URL में रखें: क्वेरी या hash मोड, नेविगेशन पर प्रतिक्रिया, विकल्प और इसे कब चुनें।"
---
# URL अडैप्टर

स्थिति को पेज के URL में रखता है: ऐसी UI स्थिति जिसे शेयर और बुकमार्क किया जा सके और जो रीलोड के बाद भी रहे।

## एक नज़र में {#overview}

URL अडैप्टर (`URLAdapter`, स्टोरेज टाइप `'url'`) हर की को URL के पैरामीटर के तौर पर रखता है, या तो क्वेरी स्ट्रिंग में (`?strata.tab=pending`) या hash वाले हिस्से में (`#strata.tab=pending`)। यह छोटी, JSON में बदली जा सकने वाली UI स्थिति के लिए बना है, जिसे रीलोड के बाद भी रहना हो और नेविगेशन के साथ आना-जाना हो: खुला टैब, फ़िल्टर, पेज नंबर, चुनी हुई चीज़। `2.5.0` में जोड़ा गया।

URL तक पहुँच अपने स्वभाव से सिंक्रोनस है, इसलिए यह अडैप्टर [सिंक्रोनस API](../../core/strata.md#synchronous-api) के साथ चलता है। यह `popstate` (क्वेरी मोड) या `hashchange` (hash मोड) भी सुनता है, इसलिए आगे/पीछे जाने और URL को हाथ से बदलने की ख़बर सब्सक्राइबर को `'remote'` बदलाव के तौर पर मिलती है।

### क्षमताएँ {#capabilities}

| फ़ीचर | सपोर्ट |
|---------|---------|
| टिकाऊपन | ❌ नहीं (जब तक URL है, तभी तक) |
| सिंक्रोनस | ✅ हाँ |
| बदलाव पर नज़र | ✅ हाँ (`popstate` / `hashchange`) |
| खोज | ✅ हाँ (कीज़ देखकर) |
| सूची बनाना | ✅ हाँ |
| क्षमता | URL में व्यावहारिक रूप से ~2 KB |
| टैब के बीच | ❌ नहीं |
| एन्क्रिप्टेड | ❌ नहीं |
| ट्रांज़ैक्शन का सपोर्ट | ❌ नहीं |

## इस्तेमाल {#usage}

URL अडैप्टर डिफ़ॉल्ट वेब सेट में नहीं है, इसलिए इसे ख़ुद रजिस्टर करें:

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## कॉन्फ़िगरेशन {#configuration}

रजिस्टर करने से पहले अडैप्टर को सीधे कॉन्फ़िगर करें। `StrataConfig.adapters` में `url` फ़ील्ड नहीं है।

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### कॉन्फ़िगरेशन के विकल्प {#configuration-options}

| विकल्प | टाइप | डिफ़ॉल्ट | मतलब |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | पैरामीटर क्वेरी स्ट्रिंग में रखने हैं या hash वाले हिस्से में। |
| `prefix` | `string` | `'strata.'` | हर पैरामीटर के नाम पर प्रीफ़िक्स, ताकि आपके अपने क्वेरी पैरामीटर से टकराव न हो। |
| `history` | `'push'` \| `'replace'` | `'replace'` | हर लिखाई पर ब्राउज़र हिस्ट्री में नई एंट्री जोड़ें, या मौजूदा एंट्री बदलें। |
| `maxLength` | `number` | `2000` | URL की कुल लंबाई (कैरेक्टर) के लिए नरम चेतावनी की सीमा। |

## फ़ीचर {#features}

### नेविगेशन पर प्रतिक्रिया {#reacting-to-navigation}

URL जब आपके कोड के बाहर से बदलता है, तो अडैप्टर बदलाव का इवेंट भेजता है: ब्राउज़र में आगे/पीछे जाना, या एड्रेस बार में बदलाव। इन पर प्रतिक्रिया देने के लिए सब्सक्राइब करें:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### क्वेरी और hash मोड {#query-vs-hash-mode}

क्वेरी मोड (`?strata.tab=...`) हर नेविगेशन पर सर्वर तक पहुँचता है और ऐसी स्थिति के लिए ठीक है जिसे SSR में पढ़ना हो। hash मोड (`#strata.tab=...`) स्थिति को पूरी तरह क्लाइंट पर रखता है; यह हिस्सा सर्वर को कभी नहीं भेजा जाता।

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## कहाँ काम आता है {#use-cases}

### 1. शेयर किए जा सकने वाले लिस्ट फ़िल्टर {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. खुला टैब, जो रीलोड के बाद भी रहे {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## सीमाएँ {#limitations}

सीमाएँ साफ़-साफ़ लिखी हैं, ताकि आप सही जगह चुनें:

- **लंबाई की सीमा।** URL की व्यावहारिक सीमा होती है (कुछ ब्राउज़र और सर्वर में लगभग 2000 कैरेक्टर)। यह अडैप्टर छोटी, सरल, JSON में बदली जा सकने वाली स्थिति के लिए है, बहुत सारे डेटा के लिए नहीं। `maxLength` से लंबी लिखाई भी होती है, पर debug में चेतावनी आती है कि कोई और स्टोरेज चुनें।
- **सर्वर को दिखता है।** `'query'` मोड में डेटा हर नेविगेशन पर सर्वर को जाता है और सर्वर, प्रॉक्सी और रेफ़रर के लॉग में दिखता है। सिर्फ़ क्लाइंट वाली स्थिति के लिए `'hash'` मोड रखें। दोनों में से किसी भी मोड में गुप्त जानकारी URL में न रखें।
- **सिर्फ़ ब्राउज़र।** ब्राउज़र के बाहर (SSR/Node) `isAvailable()` `false` लौटाता है और अडैप्टर छोड़ दिया जाता है।
- **टिकाऊ नहीं।** स्थिति तभी तक है जब तक URL है। यह टिकाऊ स्टोरेज नहीं है; वैल्यू को URL से ज़्यादा टिकना हो, तो साथ में `localStorage` या IndexedDB रखें।
- **एन्क्रिप्शन/कम्प्रेशन नहीं।** बाक़ी सब जगहों की तरह एन्क्रिप्ट और कम्प्रेस करने के लिए एसिंक्रोनस रास्ता चाहिए; वैसे भी URL अडैप्टर में बड़ी या संवेदनशील वैल्यू रखने की सलाह नहीं है।

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर: एक नज़र में](../README.md)
- [सिंक्रोनस API](../../core/strata.md#synchronous-api): `await` के बिना URL पढ़ें और लिखें
- [LocalStorage अडैप्टर](./localstorage.md): सिर्फ़ क्लाइंट पर रहने वाला टिकाऊ स्टोरेज
- [Cookie अडैप्टर](./cookies.md): छोटा स्टोरेज, जिसे सर्वर पढ़ सके
