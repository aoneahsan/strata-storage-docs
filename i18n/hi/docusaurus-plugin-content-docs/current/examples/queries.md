---
title: "स्टोर की हुई वैल्यू में क्वेरी"
topics: [examples, query]
description: "Strata Storage की डीकोड की हुई वैल्यू में सपोर्ट किए ऑपरेटर और नतीजे के विकल्पों से क्वेरी करें, और सीमाएँ जानें: की, रैपर या इंडेक्स पर क्वेरी नहीं होती।"
---

# स्टोर की हुई वैल्यू में क्वेरी

Strata Storage का `query()` चुने हुए अडैप्टर से वैल्यू पढ़ता है और डीकोड की हुई वैल्यू के फ़ील्ड मिलाता है। यह स्टोरेज की कीज़, रैपर के मेटाडेटा या डेटाबेस के इंडेक्स पर क्वेरी नहीं करता।

- [ब्राउज़र में लिखकर क्वेरी करना](#round-trip)
- [ऑपरेटर और नतीजे के विकल्प](#operators)
- [सीमाएँ](#limits)

<a id="round-trip"></a>
## 🔎 ब्राउज़र में लिखकर क्वेरी करना {#round-trip}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('member:1', {
  name: 'Sam', status: 'active', age: 27, tags: ['team'],
}, { storage: 'memory' });
await storage.set('member:2', {
  name: 'Lee', status: 'paused', age: 19, tags: ['trial'],
}, { storage: 'memory' });

const active = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({ status: 'active' }, { storage: 'memory' });
// active contains { key: 'member:1', value: { ... } }
```

`query()` को दिए ऑब्जेक्ट में वैल्यू के फ़ील्ड के नाम सीधे लिखे जाते हैं। `status` लिखें, `value.status` नहीं; लौटी हुई `key` वैल्यू के बाहर है और शर्त का फ़ील्ड नहीं है।

<a id="operators"></a>
## 🧭 ऑपरेटर और नतीजे के विकल्प {#operators}

```typescript
const adultsInTeam = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({
  age: { $gte: 18 },
  tags: { $in: ['team'] },
}, {
  storage: 'memory',
  sort: { age: -1 },
  skip: 0,
  limit: 10,
});
```

तुलना के लिए `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$regex`, `$exists` और `$type` का सपोर्ट है। `$and`, `$or` और `$not` शर्तें जोड़ते हैं। जिस फ़ील्ड में सूची हो, `$in` उससे तब मेल खाता है जब दी गई कोई भी वैल्यू उस सूची में हो; यह Strata के रैपर के टैग नहीं देखता।

मिलान के बाद `sort`, `skip` और `limit` लौटने वाली सूची को सजाते हैं। `select` वैल्यू के फ़ील्ड चुनता है। नतीजा `{ key, value }` रिकॉर्ड की सूची ही रहता है।

<a id="limits"></a>
## ⚠️ सीमाएँ {#limits}

`query()` चुने हुए अडैप्टर की कीज़ एक-एक करके देखता है और उनकी वैल्यू डीकोड करता है। `indexedDB` और `sqlite` अडैप्टर `StrataConfig` से डेटाबेस के इंडेक्स नहीं देते। बड़े या साझा डेटा पर क्वेरी और जोड़-गिनती अपने सर्वर पर करें; क्लाइंट का यह API सीमित लोकल डेटा के लिए है।
