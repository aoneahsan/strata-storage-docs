---
description: "Strata Storage का SQLite अडैप्टर iOS और Android के नेटिव डेटाबेस में की/वैल्यू रिकॉर्ड रखता है। इसमें सीधा SQL नहीं मिलता; इस पेज पर सेटअप और सीमाएँ हैं।"
---

# SQLite अडैप्टर

वैकल्पिक Capacitor SQLite अडैप्टर, Strata के की/वैल्यू रिकॉर्ड iOS और Android के नेटिव SQLite डेटाबेस में रखता है। Strata का सार्वजनिक API की/वैल्यू पर ही रहता है: `storage` से सीधा SQL, इंडेक्स या एक साथ पूरे होने वाले SQL ट्रांज़ैक्शन नहीं मिलते।

## रजिस्टर करें और जाँचें {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

इसके लिए चलता हुआ Capacitor iOS या Android ऐप और सिंक किया हुआ नेटिव प्रोजेक्ट चाहिए। ब्राउज़र के टैब से नेटिव रीड साबित नहीं हो सकती। ऐप दोबारा शुरू करके फिर पढ़ें और [डिवाइस पर जाँच की गाइड](../../../guides/platforms/device-verification.md) पर चलें।

## अलग नेटिव स्टोर {#separate-native-stores}

`SqliteAdapter` का कंस्ट्रक्टर `database` और `table` विकल्प लेता है। अलग-अलग तरह के डेटा को सच में अलग स्टोर चाहिए, तो अलग इंस्टेंस इस्तेमाल करें:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

डेटाबेस और टेबल के नाम जाँचे जाते हैं। इनमें से किसी में भी इस्तेमाल करने वाले का लिखा कुछ सीधे न डालें। नेटिव कोड में कई स्टोर और वैल्यू के रैपर वाले बदलाव प्रोडक्शन के लायक कहे जाने से पहले प्रोजेक्ट के सभी तय डिवाइस पर जाँचे जाने बाक़ी हैं।

## डीकोड की हुई वैल्यू में क्वेरी {#query-decoded-values}

`storage.query()` उस वैल्यू के फ़ील्ड देखता है जो `get()` लौटाता है। यह असली स्टोर की गई की, Strata के रैपर के मेटाडेटा या `value.*` पाथ में क्वेरी नहीं करता:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

नाम से कीज़ ढूँढने के लिए `storage.keys(/^user:/, { storage: 'sqlite' })` इस्तेमाल करें। बाक़ी पड़े रिकॉर्ड के लिए `syncStatus` को वैल्यू के अंदर रखें और `{ syncStatus: 'pending' }` से क्वेरी करें। Strata से की गई क्वेरी डीकोड किए रिकॉर्ड पढ़कर जाँचती है; यह इंडेक्स वाली नेटिव SQL क्वेरी नहीं है। ऐप को इंडेक्स वाली SQL क्वेरी चाहिए, तो नेटिव डेटाबेस का API सीधे इस्तेमाल करें।

## आकार और समय-सीमा {#size-and-expiry}

नेटिव कोड में `SqliteAdapter.size(true)` कीज़, वैल्यू और मेटाडेटा के बाइट अलग-अलग बताता है। आँकड़े असली रिकॉर्ड और प्लैटफ़ॉर्म पर निर्भर हैं। Strata के TTL से समय-सीमा पार कर चुकी वैल्यू पढ़ने पर ऐसे लगती है मानो है ही नहीं, और `cleanupExpired()` उनकी जगह ख़ाली कर सकता है। इन पर निर्भर होने से पहले अपने डिवाइस पर जाँच लें।

## ट्रांज़ैक्शन की हद {#transaction-boundary}

अडैप्टर अंदर से एक-एक करके चलने वाला बैच देता है, जो जितना हो सके उतना करता है; `capabilities.transactional` false है। बाद का काम विफल हो, तो पहले पक्की हो चुकी लिखाई वापस नहीं होती। कई लिखाइयों का एक साथ सफल होना ज़रूरी हो, तो ऐप में ही संभलने का रास्ता बनाएँ।

नेटिव स्टोर, अलगाव, समय-सीमा और आकार का हिसाब [डिवाइस पर जाँच](../../../guides/platforms/device-verification.md) में है। यह पेज सिम्युलेटर या असली डिवाइस के किसी नतीजे का दावा नहीं करता।
