---
description: "Strata Storage से ऐप की छोटी सेटिंग नेटिव प्राथमिकताओं में रखें: iOS पर UserDefaults, Android पर SharedPreferences। सेटअप, कॉन्फ़िगरेशन और डिवाइस की जाँच।"
---

# Preferences अडैप्टर

Capacitor के ज़रिए ऐप की छोटी सेटिंग iOS और Android की नेटिव प्राथमिकताओं में रखें।

## सेटअप {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

नेटिव Capacitor ऐप में स्टोरेज के पहले नेटिव काम से पहले `registerCapacitorAdapters` को कॉल करें। ब्राउज़र में यह फ़ंक्शन नेटिव अडैप्टर रजिस्टर किए बिना लौट आता है।

## कॉन्फ़िगरेशन {#configuration}

`StrataConfig.adapters.preferences` एक बूलियन लेता है। इसमें App Group, की के प्रीफ़िक्स या iCloud सिंक का विकल्प नहीं है। कीज़ के समूह अलग रखने हों, तो इंस्टेंस का `namespace` इस्तेमाल करें।

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

बड़े रिकॉर्ड के लिए [SQLite अडैप्टर](./sqlite.md) या [Filesystem अडैप्टर](./filesystem.md) इस्तेमाल करें। संवेदनशील वैल्यू के लिए [Secure अडैप्टर](./secure.md) इस्तेमाल करें।

## जाँच {#verification}

नेटिव पढ़ने, लिखने, टिके रहने और उपलब्धता की जाँच अब भी iOS और Android डिवाइस पर करनी होगी। [डिवाइस पर जाँच की गाइड](../../../guides/platforms/device-verification.md) देखें।
