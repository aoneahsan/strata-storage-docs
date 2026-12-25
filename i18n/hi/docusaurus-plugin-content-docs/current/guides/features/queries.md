---
title: "क्वेरी गाइड: स्टोर की हुई वैल्यू छाँटना"
description: "स्टोर की हुई वैल्यू को फ़ील्ड के सीधे नाम पर MongoDB जैसी शर्तों से छाँटें: Strata Storage के ऑपरेटर, क्वेरी के विकल्प और लोकल क्वेरी की सीमाएँ।"
sidebar_label: "क्वेरी गाइड"
---

# क्वेरी गाइड

Strata Storage में MongoDB जैसी क्वेरी से डेटा खोजने और छाँटने की गाइड।

## एक नज़र में {#overview}

Strata Storage में एक दमदार क्वेरी इंजन है, जो MongoDB जैसे तरीक़े से जटिल फ़िल्टर लगा सकता है।

> **ज़रूरी: क्वेरी आपकी स्टोर की हुई वैल्यू से, फ़ील्ड के सीधे नाम पर मिलान करती है।** `storage.query(condition)` हर शर्त को आपकी स्टोर की हुई **डीकोड की हुई वैल्यू** पर परखता है, और फ़ील्ड के **सीधे** नाम लेता है (अंदर के फ़ील्ड के लिए डॉट वाला पाथ)। फ़ील्ड के आगे `value.` **न** लगाएँ: `{ 'value.age': 18 }` से कुछ नहीं मिलता।
>
> रिकॉर्ड का **रैपर** वैल्यू नहीं है, इसलिए रैपर के मेटाडेटा पर क्वेरी **नहीं** हो सकती: स्टोरेज की **की**, `set(key, value, { tags })` को दिए **टैग**, और `created` / `updated` / `expires` टाइमस्टैंप `query()` से नहीं छाँटे जा सकते। एक तरह के रिकॉर्ड चुनने हों, तो वैल्यू में पहचान वाला फ़ील्ड रखें (जैसे `type: 'user'`) और उस पर क्वेरी करें; टैग से एक साथ काम करना हो, तो `clear({ tags })` इस्तेमाल करें। (*आपकी वैल्यू के अंदर* ही `tags` नाम का फ़ील्ड हो, तो उस पर `{ tags: ... }` से क्वेरी ज़रूर हो सकती है।)

## क्विक स्टार्ट {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Simple query — match fields on the stored value by bare name
const users = await storage.query({
  age: { $gte: 18 }
});

// Complex query
const results = await storage.query({
  $and: [
    { status: 'active' },
    { roles: { $in: ['premium'] } },
    { createdAt: { $gt: new Date('2024-01-01').getTime() } }
  ]
});
```

## क्वेरी लिखने का तरीक़ा {#query-syntax}

### बुनियादी क्वेरी {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### तुलना के ऑपरेटर {#comparison-operators}

```typescript
// Numeric comparisons
await storage.query({ age: { $gt: 18 } });   // Greater than
await storage.query({ age: { $gte: 18 } });  // Greater than or equal
await storage.query({ age: { $lt: 65 } });   // Less than
await storage.query({ age: { $lte: 65 } });  // Less than or equal
await storage.query({ age: { $eq: 25 } });   // Equal
await storage.query({ age: { $ne: 25 } });   // Not equal

// Range query (inclusive lo/hi — combined operators are AND-ed)
await storage.query({
  price: { $gte: 10, $lte: 100 }
});
```

### स्ट्रिंग के ऑपरेटर {#string-operators}

```typescript
// String matching
await storage.query({
  name: { $regex: '^John' },
  email: { $regex: '@example.com$' },
  description: { $regex: 'important' }
});

// Regular expression
await storage.query({
  username: { $regex: /^user_\d+$/ }
});
```

### सूची के ऑपरेटर {#array-operators}

```typescript
// Array contains ($in matches when the array holds any listed element).
// `tags` here is an array property ON the stored value — not the metadata tags
// passed to set(key, value, { tags }), which query() cannot see.
await storage.query({
  tags: { $in: ['featured'] }
});

// Array contains any
await storage.query({
  tags: { $in: ['premium', 'featured'] }
});

// Array contains all — $and of memberships
await storage.query({
  // $containsAll = every tag present
  $and: [
    { tags: { $in: ['verified'] } },
    { tags: { $in: ['premium'] } }
  ]
});

// Array length is NOT a supported operator — filter on the results client-side:
const withManyItems = (await storage.query({ items: { $exists: true } }))
  .filter((r) => Array.isArray(r.value.items) && r.value.items.length >= 5);
```

### तर्क के ऑपरेटर {#logical-operators}

```typescript
// AND
await storage.query({
  $and: [
    { status: 'active' },
    { age: { $gte: 18 } }
  ]
});

// OR
await storage.query({
  $or: [
    { role: 'admin' },
    { role: 'moderator' }
  ]
});

// NOT
await storage.query({
  $not: { status: 'deleted' }
});
```

### तारीख़ की क्वेरी {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## उन्नत क्वेरी {#advanced-queries}

### अंदर के ऑब्जेक्ट पर क्वेरी {#nested-object-queries}

```typescript
// Query nested properties
await storage.query({
  'address.city': 'New York',
  'address.zip': { $regex: '^10' }
});

// Complex nested queries ($in checks array membership)
await storage.query({
  orders: {
    $in: [{
      status: 'completed',
      amount: { $gte: 100 }
    }]
  }
});
```

### की से छाँटना {#filtering-by-key}

`query()` स्टोर की हुई **वैल्यू** से मिलान करता है, स्टोरेज की **की** से नहीं; `{ key: { $regex: ... } }` आपकी वैल्यू में `key` नाम का फ़ील्ड ढूँढता है (जो शायद ही कभी आपका इरादा हो)। की से चुनना हो, तो कीज़ की सूची लेकर ख़ुद छाँटें, फिर जो चाहिए उन्हें पढ़ें:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### वैल्यू में रखे मेटाडेटा पर क्वेरी {#querying-embedded-metadata}

रिकॉर्ड के रैपर के `metadata` और बाइट वाले `size` पर क्वेरी **नहीं** हो सकती। ऐसी चीज़ों से छाँटना हो, तो उन्हें वैल्यू में आम फ़ील्ड की तरह रखें और सीधे नाम से क्वेरी करें:

```typescript
await storage.set('doc:1', {
  source: 'api',
  version: 3,
  payload: { /* ... */ }
});

await storage.query({
  source: 'api',
  version: { $gte: 2 }
});
```

## क्वेरी के विकल्प {#query-options}

```typescript
// Limit results
const top10 = await storage.query(condition, {
  limit: 10
});

// Skip results (pagination)
const page2 = await storage.query(condition, {
  skip: 20,
  limit: 10
});

// Sort results (sort keys are bare value-field names — the engine reads value.<field>)
const sorted = await storage.query(condition, {
  sort: {
    createdAt: -1, // Descending
    name: 1        // Ascending
  }
});
```

## असली उदाहरण {#real-world-examples}

### यूज़र संभालना {#user-management}

```typescript
class UserQuery {
  async findActiveUsers() {
    return await storage.query({
      type: 'user',
      status: 'active',
      lastLogin: {
        $gt: Date.now() - 30 * 24 * 60 * 60 * 1000 // 30 days
      }
    });
  }
  
  async findUsersByRole(role: string) {
    return await storage.query({
      type: 'user',
      roles: { $in: [role] }
    });
  }
  
  async findPremiumUsers() {
    return await storage.query({
      type: 'user',
      $or: [
        { subscription: 'premium' },
        { subscription: 'enterprise' }
      ]
    });
  }
}
```

### प्रोडक्ट की सूची {#product-catalog}

```typescript
class ProductQuery {
  async searchProducts(criteria: SearchCriteria) {
    const query: QueryCondition = {
      type: 'product'
    };
    
    if (criteria.category) {
      query.category = criteria.category;
    }
    
    if (criteria.minPrice || criteria.maxPrice) {
      query.price = {
        $gte: criteria.minPrice || 0,
        $lte: criteria.maxPrice || Infinity
      };
    }
    
    if (criteria.inStock) {
      query.stock = { $gt: 0 };
    }
    
    if (criteria.tags?.length) {
      // `tags` is an array property on the product value
      query.tags = { $in: criteria.tags };
    }
    
    return await storage.query(query, {
      sort: { popularity: -1 },
      limit: criteria.limit || 20
    });
  }
}
```

### एनालिटिक्स और रिपोर्ट {#analytics--reporting}

```typescript
class Analytics {
  async getDailyStats(date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    
    return await storage.query({
      type: 'event',
      createdAt: { $gte: start.getTime(), $lte: end.getTime() }
    });
  }
  
  async getErrorLogs(severity: string) {
    return await storage.query({
      type: 'log',
      level: severity,
      resolved: false
    }, {
      sort: { createdAt: -1 },
      limit: 100
    });
  }
}
```

## परफ़ॉर्मेंस बेहतर करना {#performance-optimization}

### स्टोरेज चुनना {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### क्वेरी को हल्का रखना {#query-optimization}

```typescript
// query() scans every key in the selected storage and matches the decoded value,
// so keep conditions selective and cap the result set with `limit`.

// Good — selective conditions + a limit
await storage.query({
  type: 'user',
  status: 'active'
}, { limit: 50 });

// Costly — matches a large share of records
await storage.query({
  status: 'active'
});
```

### क्वेरी के नतीजे कैश करना {#caching-query-results}

```typescript
class CachedQuery {
  private cache = new Map();
  
  async query(condition: QueryCondition, ttl = 60000) {
    const cacheKey = JSON.stringify(condition);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      return cached.results;
    }
    
    const results = await storage.query(condition);
    this.cache.set(cacheKey, {
      results,
      expires: Date.now() + ttl
    });
    
    return results;
  }
}
```

## सीमाएँ {#limitations}

1. **जॉइन नहीं**: अलग-अलग कीज़ का डेटा आपस में जोड़ा नहीं जा सकता
2. **जोड़-गिनती नहीं**: sum, avg, count जैसे काम नहीं हैं
3. **मेमोरी की सीमा**: बहुत बड़े नतीजे परफ़ॉर्मेंस पर असर डाल सकते हैं
4. **इंडेक्स नहीं**: हर क्वेरी स्टोर का हर रिकॉर्ड पढ़कर डीकोड करती है

## अच्छे तरीक़े {#best-practices}

1. **की के प्रीफ़िक्स रखें**: जहाँ हो सके, की के पैटर्न से छाँटें
2. **नतीजे सीमित रखें**: बड़े डेटा पर हमेशा limit दें
3. **की से पढ़ें**: की पहले से पता हो, तो `get()` इस्तेमाल करें
4. **नतीजे कैश करें**: जहाँ ठीक लगे, क्वेरी के नतीजे कैश करें
5. **परफ़ॉर्मेंस जाँचें**: बड़े डेटा पर क्वेरी का समय नापें

## यह भी देखें {#see-also}

- [API रेफ़रेंस - क्वेरी](../../api/features/query.md)
- [स्टोरेज अडैप्टर](../../api/adapters/README.md)
- [स्टोरेज के काम को मापना](../../examples/performance.md)
