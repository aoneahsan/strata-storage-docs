---
description: "Strata Storage का filesystem अडैप्टर Capacitor के ज़रिए iOS और Android पर वैल्यू को नेटिव फ़ाइलों में रखता है: सेटअप, क्षमताएँ और मेथड का रेफ़रेंस।"
---

# Filesystem अडैप्टर

Capacitor के ज़रिए iOS और Android के नेटिव फ़ाइल सिस्टम में स्टोरेज।

> **v2.6.0:** `FilesystemAdapter` में अब iOS और Android का असली नेटिव कोड है। `isAvailable()` दोनों प्लैटफ़ॉर्म पर `true` लौटाता है। इससे पहले के वर्शन में नेटिव कोड नहीं था, इसलिए यह अडैप्टर डिवाइस पर असल में उपलब्ध नहीं था।
>
> **डिवाइस पर जाँच बाक़ी है:** नेटिव कोड पूरा है और उसकी कोड समीक्षा हो चुकी है। सिम्युलेटर और असली डिवाइस पर पुष्टि का हिसाब [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md) में है।

## एक नज़र में {#overview}

हर की, ऐप के सैंडबॉक्स वाले स्टोरेज के एक अलग सबफ़ोल्डर में, एक JSON फ़ाइल के तौर पर रहती है:

- **iOS:** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

फ़ाइल में JSON बना हुआ पूरा `StorageValue` रैपर होता है, इसलिए लिखने और वापस पढ़ने पर TTL, टैग और मेटाडेटा बने रहते हैं। लिखते समय एक तैयारी वाला चरण आता है, ताकि बदलाव एक ही बार में हो: वैल्यू पहले आरक्षित सबफ़ोल्डर `strata_storage/.strata-staging/` की अस्थायी फ़ाइल में लिखी जाती है, फिर नाम बदलकर अपनी जगह पहुँचती है। इसका मक़सद है कि स्टोर की हुई वैल्यू की जगह अधूरी लिखाई न आ जाए; क्रैश वाले रास्ते की ऊपर बताई डिवाइस जाँच अब भी बाक़ी है।

वेब (बिना Capacitor) पर `isAvailable()` `false` लौटाता है और सारी कॉल मेमोरी वाले फ़ॉलबैक पर जाती हैं।

### क्षमताएँ {#capabilities}

| फ़ीचर | सपोर्ट |
|---------|---------|
| टिकाऊपन | ✅ हाँ (ऐप के सैंडबॉक्स का फ़ाइल सिस्टम) |
| सिंक्रोनस | ❌ नहीं (एसिंक्रोनस I/O) |
| बदलाव पर नज़र | ✅ हाँ |
| खोज | ✅ सीमित (की के प्रीफ़िक्स से) |
| सूची बनाना (`keys()`) | ✅ हाँ |
| क्षमता | डिवाइस पर ऐप के लिए उपलब्ध स्टोरेज जितनी |
| परफ़ॉर्मेंस | फ़ाइल I/O की रफ़्तार (बदलती रहती है; बहुत सारी छोटी कीज़ पर SQLite से धीमी) |
| TTL का सपोर्ट | ✅ हाँ (वैल्यू के रैपर में रहता है) |
| बैच का सपोर्ट | ✅ हाँ |
| ट्रांज़ैक्शन का सपोर्ट | ❌ नहीं |
| `size(true)` | ✅ हाँ (v2.6.0+) |

## इस्तेमाल {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## API रेफ़रेंस {#api-reference}

सारे मेथड `BaseAdapter` के मानक नियमों पर चलते हैं। इस अडैप्टर की अपनी ख़ास बातें नीचे हैं।

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

iOS या Android पर Capacitor ऐप के अंदर चलने पर `true` लौटाता है। ब्राउज़र में `false` लौटाता है।

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

`strata_storage/<sanitised-key>.json` पढ़कर स्टोर किया हुआ `StorageValue<T>` रैपर वापस बनाता है। फ़ाइल न हो तो `null` लौटाता है। फ़ाइल में सही JSON न हो, तब भी `null` लौटाता है (मानो वैल्यू थी ही नहीं); ख़राब पुरानी फ़ाइलों पर एरर नहीं आता।

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

`value` को JSON बनाकर नाम बदलने के ज़रिए एक ही बार में लिखता है:

1. `strata_storage/.strata-staging/<sanitised-key>.tmp` में लिखना
2. नाम बदलकर `strata_storage/<sanitised-key>.json` करना

इससे प्रोसेस बीच में रुक जाए, तो भी अधूरी फ़ाइल नहीं दिखती।

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

`strata_storage/<sanitised-key>.json` को मिटाता है। फ़ाइल न हो तो कुछ नहीं करता।

### `clear(): Promise<void>` {#clear-promisevoid}

`strata_storage/` की हर `.json` फ़ाइल मिटाता है। तैयारी वाले सबफ़ोल्डर की फ़ाइलें भी हटती हैं। ख़ुद फ़ोल्डर नहीं मिटता।

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

`strata_storage/` की सूची बनाता है, हर `.json` फ़ाइल के नाम को वापस असली रूप में लाता है और असली कीज़ लौटाता है। `.strata-staging/` की अस्थायी फ़ाइलें इस सूची में कभी नहीं आतीं; जिस की का नाम अस्थायी फ़ाइल जैसा हो (जैसे `"backup.tmp"`), वह भी सुरक्षित रहती है और `keys()` उसे लौटाता है।

`pattern` देने पर लौटने वाली सूची प्रीफ़िक्स या glob से छाँटी जाती है।

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

`strata_storage/` की सभी `.json` फ़ाइलों के बाइट जोड़ता है।

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` सभी कीज़ के बाइट का जोड़ है, `detailed.values` JSON बनी वैल्यू के बाइट का जोड़ है, और `detailed.metadata` में टाइमस्टैंप, टैग और मेटाडेटा के फ़ील्ड आते हैं।

## कॉन्फ़िगरेशन {#configuration}

`FilesystemAdapter` का कंस्ट्रक्टर अभी कोई विकल्प नहीं लेता। स्टोरेज के सबफ़ोल्डर का नाम (`strata_storage`) और तैयारी वाला फ़ोल्डर (`strata_storage/.strata-staging`) तय हैं।

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## प्लैटफ़ॉर्म से जुड़ी बातें {#platform-notes}

### iOS {#ios}

फ़ाइलें ऐप की `NSDocumentsDirectory` में रहती हैं, यानी डिफ़ॉल्ट रूप से iCloud बैकअप में शामिल होती हैं। बड़ा डेटा या ऐसा डेटा रखना हो जिसे दोबारा बनाया जा सके (कैश, निकाला हुआ डेटा), तो फ़ोल्डर पर `NSURLIsExcludedFromBackupKey` रिसोर्स वैल्यू सेट करके उसे बैकअप से बाहर रखें; अडैप्टर यह अपने आप नहीं करता।

### Android {#android}

फ़ाइलें `Context.getFilesDir()` में रहती हैं, जो ऐप का अंदरूनी निजी स्टोरेज है। फ़ाइल सिस्टम की कोई अनुमति नहीं चाहिए (न `READ_EXTERNAL_STORAGE`, न `WRITE_EXTERNAL_STORAGE`)।

Filesystem अडैप्टर वैल्यू को सादे JSON में रखता है और अपनी ओर से एन्क्रिप्ट नहीं करता। संवेदनशील डेटा के लिए [Secure अडैप्टर](./secure.md) इस्तेमाल करें, जो हर एंट्री को Android Keystore में रखी कुंजी से एन्क्रिप्ट करता है।

## कहाँ काम आता है {#use-cases}

### बड़े दस्तावेज़ रखना {#persisting-large-documents}

Filesystem अडैप्टर सबसे ज़्यादा वहाँ काम आता है जहाँ वैल्यू Preferences (छोटी वैल्यू के लिए) के हिसाब से बहुत बड़ी हो, या अपने आप एक फ़ाइल जैसी हो, जैसे कैश किए API जवाब, लोगों के लिखे ड्राफ़्ट या एक्सपोर्ट की हुई रिपोर्ट।

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### ऑफ़लाइन दस्तावेज़ों का स्टोर {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## सीमाएँ {#limitations}

- **सबफ़ोल्डर की परतें नहीं**: सारी फ़ाइलें एक ही `strata_storage/` फ़ोल्डर में रहती हैं। की के नाम में आए स्लैश अंडरस्कोर बन जाते हैं; हर की के लिए अंदर-अंदर फ़ोल्डर नहीं बनते।
- **ट्रांज़ैक्शन नहीं**: SQLite के उलट, एक ही की पर एक साथ हुई लिखाइयाँ आपस में टकरा सकती हैं। अडैप्टर को एक समय में एक ही जगह से इस्तेमाल करें या अपना लॉक लगाएँ।
- **बहुत सारी छोटी कीज़ पर SQLite से धीमा**: हर की के लिए अलग फ़ाइल I/O चाहिए। छोटी वैल्यू बार-बार पढ़नी-लिखनी हों, तो [SQLite अडैप्टर](./sqlite.md) बेहतर है।
- **ब्राउज़र में उपलब्ध नहीं**: Capacitor रनटाइम के बाहर `isAvailable()` `false` लौटाता है।

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर: एक नज़र में](../README.md)
- [SQLite अडैप्टर](./sqlite.md): बहुत सारी छोटी की/वैल्यू जोड़ियों के लिए बेहतर
- [प्लैटफ़ॉर्म गाइड: iOS](../../../guides/platforms/ios.md)
- [प्लैटफ़ॉर्म गाइड: Android](../../../guides/platforms/android.md)
- [डिवाइस पर जाँच की गाइड](../../../guides/platforms/device-verification.md)
