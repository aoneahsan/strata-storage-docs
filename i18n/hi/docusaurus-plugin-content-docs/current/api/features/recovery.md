---
description: "जिस डेटा का चुपचाप खोना मंज़ूर नहीं, उसके लिए Strata Storage की वैकल्पिक रिकवरी: इंटीग्रिटी चेकसम, पक्की लिखाई, पढ़ते समय सुधार वाला मिरर और स्नैपशॉट बैकअप।"
---

# रिकवरी और इंटीग्रिटी

## एक नज़र में {#overview}

Strata Storage में ऐसे डेटा के लिए रिकवरी के कई वैकल्पिक फ़ीचर हैं जिसका चुपचाप खो जाना मंज़ूर नहीं: इंटीग्रिटी चेकसम, पक्की लिखाई, पढ़ते समय सुधार वाला मिरर, और इंटीग्रिटी जाँचे हुए स्नैपशॉट। `2.5.0` में जोड़े गए। **यहाँ का हर फ़ीचर डिफ़ॉल्ट रूप से बंद है**; हर एक का कुछ बोझ है, इसलिए वही चालू करें जिसकी आपके डेटा को ज़रूरत हो।

## फ़ीचर {#features}

- **इंटीग्रिटी चेकसम**: पढ़ते समय तेज़ FNV-1a चेकसम से अनजाने में हुई ख़राबी पकड़ता है।
- **पक्की लिखाई**: हर लिखाई को वापस पढ़ता है और पुष्टि होने तक दोबारा कोशिश करता है।
- **मिरर**: लिखाई की कॉपी बैकअप अडैप्टर में रखता है, और ख़राबी मिलने या मुख्य जगह पर वैल्यू न होने पर वहीं से वापस लाता है (पढ़ते समय सुधार)।
- **स्नैपशॉट और अपने आप बैकअप**: कहीं भी ले जाने लायक, चेकसम से जाँचे हुए बैकअप बनाता है और उन्हें तय समय पर चलाता है।

## इंटीग्रिटी चेकसम {#integrity-checksums}

इंस्टेंस पर `integrity: true` से, या हर कॉल पर `{ verify: true }` से चालू करें। Strata हर स्टोर की हुई वैल्यू का FNV-1a चेकसम निकालता है और हर बार पढ़ते समय जाँचता है।

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

पढ़ते समय जाँच विफल हो, तो Strata इस क्रम में चलता है:

1. `mirror` कॉन्फ़िगर हो, तो मिरर से सुधारने की कोशिश करता है (नीचे देखें)।
2. नहीं तो, `{ ignoreCorruption: true }` दिया गया हो, तो `null` लौटाता है।
3. नहीं तो, `IntegrityError` देता है।

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **साफ़ बात:** ये चेकसम **FNV-1a हैं, जो क्रिप्टोग्राफ़िक नहीं है**। ये कम ख़र्च में *अनजाने में हुई* ख़राबी पकड़ते हैं: अधूरी लिखाई, पलटे हुए बिट, आधा स्टोरेज। जान-बूझकर की गई छेड़छाड़ को ये **नहीं** रोकते: जो हमलावर वैल्यू बदल सकता है, वह चेकसम भी दोबारा निकाल सकता है। छेड़छाड़ से बचाव के लिए [एन्क्रिप्शन फ़ीचर](../../guides/features/encryption.md) इस्तेमाल करें।

### अलग से चलने वाले चेकसम फ़ंक्शन {#standalone-checksum-helpers}

चेकसम के फ़ंक्शन सीधे इस्तेमाल के लिए एक्सपोर्ट होते हैं:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

चेकसम न दिया जाए, तो `verifyChecksum` `true` लौटाता है, इसलिए इसे बिना किसी शर्त के कॉल करना सुरक्षित है।

## पक्की लिखाई {#durable-writes}

इंस्टेंस पर `durableWrites: true` से, या हर कॉल पर `{ durable: true }` से चालू करें। लिखने के बाद Strata वैल्यू वापस पढ़कर चेकसम मिलाता है और फ़र्क़ होने पर दोबारा कोशिश करता है। कुछ कोशिशों के बाद भी लिखाई पक्की न हो, तो `StorageError` देता है।

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

इससे हर लिखाई पर एक रीड बढ़ती है। इसे उन लिखाइयों के लिए रखें जो खोनी नहीं चाहिए, बार-बार चलने वाले कामों के लिए नहीं।

## मिरर (पढ़ते समय सुधार) {#mirroring-read-repair}

`mirror: [storageType, ...]` हर लिखाई और हटाने को सूची में दिए बैकअप स्टोरेज पर भी करता है। मुख्य जगह पर वैल्यू न मिले या इंटीग्रिटी की जाँच में ख़राबी निकले, तो Strata उस पहले मिरर से वैल्यू लाता है जो अब भी सही निकले, और मुख्य जगह को वहीं सुधार देता है।

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

मिरर के अडैप्टर इंस्टेंस पर रजिस्टर होने चाहिए (डिफ़ॉल्ट वेब अडैप्टर में `localStorage` और `indexedDB` आते हैं)। मिरर की विफलता लॉग होती है, पर मुख्य काम कभी नहीं रुकता।

## स्नैपशॉट और अपने आप बैकअप {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` सारा डेटा (मेटाडेटा समेत) कहीं भी ले जाने लायक स्ट्रिंग में एक्सपोर्ट करता है, जिसमें चेकसम का मैनिफ़ेस्ट होता है। `restore()` वह चेकसम जाँचता है और बैकअप ख़राब हो तो `IntegrityError` देता है। `restore()` सीधी `export()` स्ट्रिंग (बिना मैनिफ़ेस्ट) भी लेता है।

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

स्नैपशॉट का डेटा पूरे वैल्यू रैपर के साथ वापस आता है, इसलिए TTL, टैग, एन्क्रिप्शन के फ़्लैग और चेकसम बने रहते हैं (`import()` के उलट, जो वैल्यू को `set()` से फिर रैपर में रखता है)।

### तय समय पर अपने आप बैकअप {#scheduled-auto-backup}

`autoBackup` किसी टिकाऊ अडैप्टर में तय समय पर स्नैपशॉट लेता रहता है:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

`storage.close()` कॉल करने पर टाइमर अपने आप बंद हो जाता है।

## कॉन्फ़िगरेशन रेफ़रेंस {#configuration-reference}

| कॉन्फ़िगरेशन का फ़ील्ड | हर कॉल का विकल्प | डिफ़ॉल्ट | असर |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | बंद | हर वैल्यू का FNV-1a चेकसम निकालना और जाँचना। |
| `durableWrites: boolean` | `durable: boolean` | बंद | हर लिखाई वापस पढ़कर जाँचना, फ़र्क़ हो तो दोबारा कोशिश करना। |
| `mirror: StorageType[]` | — | कोई नहीं | लिखाई और हटाने की कॉपी बैकअप में रखना; ख़राबी या वैल्यू न मिलने पर पढ़ते समय सुधारना। |
| `autoBackup: { interval, storage, key? }` | — | कोई नहीं | किसी टिकाऊ अडैप्टर में तय समय पर `snapshot()`। |
| — | `ignoreCorruption: boolean` | बंद | इंटीग्रिटी की जाँच विफल होने पर (मिरर से सुधार के बाद), एरर देने के बजाय `null` लौटाना। |

## ख़र्च और समझौते {#cost--trade-offs}

- इंटीग्रिटी हर वैल्यू पर पढ़ते और लिखते समय एक छोटा हैश जोड़ती है।
- पक्की लिखाई हर लिखाई पर एक रीड जोड़ती है।
- मिरर लिखाई का ख़र्च मिरर की गिनती जितना गुना कर देता है।
- अपने आप बैकअप हर बार सारा डेटा सीरियलाइज़ करता है; समय और टिकाऊ अडैप्टर अपने डेटा के आकार के हिसाब से चुनें।

इन्हें पूरे इंस्टेंस पर नहीं, ज़रूरत वाले डेटा पर ही चालू करें, जब तक पूरे स्टोर की रिकवरी बेहद ज़रूरी न हो।

## यह भी देखें {#see-also}

- [Strata क्लास API](../core/strata.md): `snapshot()`, `restore()`, रिकवरी का कॉन्फ़िगरेशन
- [एरर क्लास](../core/errors.md): `IntegrityError`, `StorageError`
- [एन्क्रिप्शन](../../guides/features/encryption.md): छेड़छाड़ से बचाव के लिए (चेकसम क्रिप्टोग्राफ़िक नहीं हैं)
