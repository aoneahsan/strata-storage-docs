---
title: "Capacitor प्लैटफ़ॉर्म गाइड"
topics: [capacitor, ios, android]
description: "Capacitor ऐप में Strata Storage: strata-storage/capacitor से नेटिव preferences, sqlite, secure और filesystem अडैप्टर रजिस्टर करें, फिर उन्हें जाँचें।"
---

# Capacitor प्लैटफ़ॉर्म गाइड

Strata Storage के मुख्य एंट्री पॉइंट में वेब अडैप्टर हैं। नेटिव `preferences`, `sqlite`, `secure` और `filesystem` अडैप्टर ज़रूरत पड़ने पर `strata-storage/capacitor` से जोड़े जाते हैं।

Strata Storage 5.x, Capacitor 9 के लिए है। नेटिव प्लगइन को Android API 26 या नया और iOS 16 या नया चाहिए।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

पैकेज इंस्टॉल करने के बाद अपने ऐप के नेटिव प्रोजेक्ट बिल्ड और सिंक करें। नेटिव प्लगइन सिर्फ़ Capacitor के iOS या Android ऐप के अंदर चलता है।

## बुनियादी सेटअप {#basic-setup}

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
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` वेब अडैप्टर रजिस्टर करता है। `registerCapacitorAdapters()` नेटिव प्लैटफ़ॉर्म पर नेटिव अडैप्टर जोड़कर इंस्टेंस ताज़ा करता है; ब्राउज़र में वह उन्हें रजिस्टर किए बिना लौट आता है। इसे पहले नेटिव काम से पहले कॉल करें। हर स्क्रीन के लिए नया इंस्टेंस बनाने के बजाय पूरे ऐप में एक ही तैयार इंस्टेंस रखें।

## प्लैटफ़ॉर्म पहचानना {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

किसी वैल्यू को ख़ास स्टोरेज चाहिए, तो अडैप्टर नाम देकर चुनें:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

`storage` विकल्प रजिस्टर किया हुआ अडैप्टर चुनता है। इससे `preferences` ब्राउज़र में उपलब्ध नहीं हो जाता। साझा कोड के लिए `defaultStorages` की सूची में वेब के फ़ॉलबैक रखें, और नाम देकर चुना हर नेटिव रास्ता डिवाइस पर जाँचें।

## नेटिव अडैप्टर का कॉन्फ़िगरेशन {#native-adapter-configuration}

`StrataConfig.adapters.preferences` और `.secure` बूलियन लेते हैं। ऊपर के स्तर के `StorageOptions` में बायोमेट्रिक का संदेश, हर कॉल के लिए filesystem का फ़ोल्डर या Android की preference फ़ाइल का नाम नहीं मिलता। अलग-अलग SQLite डेटाबेस चाहिए, तो अलग `SqliteAdapter` इंस्टेंस बनाएँ, हर एक को उसके अपने `Strata` इंस्टेंस पर रजिस्टर करें, फिर `refreshAdapters()` कॉल करें; [SQLite अडैप्टर का रेफ़रेंस](../../api/adapters/capacitor/sqlite.md) देखें।

## टेस्ट करना {#testing}

iOS और Android, दोनों पर [डिवाइस पर जाँच की गाइड](./device-verification.md) के हिसाब से चलें। ब्राउज़र के टेस्ट से वेब अडैप्टर और प्लगइन के फ़ॉलबैक की जाँच होती है, नेटिव में डेटा टिकने की नहीं। नेटिव कोड बदलने के बाद, जाँचने से पहले अपना ऐप सिंक करके फिर से बिल्ड करें।

## यह भी देखें {#see-also}

- [Android गाइड](./android.md)
- [iOS गाइड](./ios.md)
- [वेब गाइड](./web.md)
- [कई स्टोरेज के उदाहरण](../../examples/multi-storage.md)
