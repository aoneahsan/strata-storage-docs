---
title: "کوئری گائیڈ: محفوظ ویلیوز چھاننا"
description: "Strata Storage میں فیلڈز کے ناموں پر MongoDB جیسی شرطوں سے محفوظ ویلیوز چھانیں: آپریٹرز، کوئری کے آپشنز اور مقامی کوئری کی حدود۔"
sidebar_label: "کوئری گائیڈ"
---

# کوئری گائیڈ

Strata Storage میں MongoDB جیسی کوئریز سے ڈیٹا ڈھونڈنے اور چھاننے کی گائیڈ۔

## جائزہ {#overview}

Strata Storage کا کوئری انجن پیچیدہ شرطوں سے چھاننے کی سپورٹ کرتا ہے، اور لکھنے کا طریقہ MongoDB کی کوئری جیسا ہے۔

> **اہم: کوئری آپ کی محفوظ کی ہوئی ویلیو سے، صرف فیلڈ کے نام پر ملان کرتی ہے۔** `storage.query(condition)` ہر شرط کو آپ کی **ڈی کوڈ کی ہوئی ویلیو** پر، **سادہ** فیلڈ ناموں سے جانچتا ہے (اندر کے فیلڈز کے لیے نقطوں والا پاتھ)۔ فیلڈز پر `value.` کا سابقہ **نہ** لگائیں؛ `{ 'value.age': 18 }` سے کچھ نہیں ملتا۔
>
> ریکارڈ کا **ریپر** ویلیو نہیں ہے، اس لیے ریپر کے میٹا ڈیٹا پر کوئری **نہیں** ہو سکتی: اسٹوریج کی **کی**، `set(key, value, { tags })` کو دیے گئے **ٹیگز**، اور `created` / `updated` / `expires` کے ٹائم اسٹیمپس `query()` سے نہیں چھانے جا سکتے۔ ایک قسم کے ریکارڈ چننے ہوں تو ویلیو میں پہچان کا فیلڈ رکھیں (مثلاً `type: 'user'`) اور اسی پر کوئری کریں؛ ٹیگ سے اکٹھا کام کرنا ہو تو `clear({ tags })` استعمال کریں۔ (*آپ کی ویلیو میں* `tags` ہی نام کی پراپرٹی ہو تو اس پر، ظاہر ہے، `{ tags: ... }` سے کوئری ہو سکتی ہے۔)

## فوری آغاز {#quick-start}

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

## کوئری لکھنے کا طریقہ {#query-syntax}

### بنیادی کوئریز {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### موازنے کے آپریٹرز {#comparison-operators}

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

### سٹرنگ کے آپریٹرز {#string-operators}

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

### فہرست کے آپریٹرز {#array-operators}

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

### منطقی آپریٹرز {#logical-operators}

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

### تاریخ پر کوئری {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## ایڈوانسڈ کوئریز {#advanced-queries}

### اندر کے آبجیکٹس پر کوئری {#nested-object-queries}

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

### کی سے چھاننا {#filtering-by-key}

`query()` محفوظ **ویلیو** سے ملان کرتا ہے، اسٹوریج کی **کی** سے نہیں؛ `{ key: { $regex: ... } }` آپ کی ویلیو میں `key` ہی نام کی پراپرٹی ڈھونڈتا ہے (جو تقریباً کبھی آپ کا مطلب نہیں ہوتا)۔ کی سے چننا ہو تو کیز کی فہرست لے کر خود چھانیں، پھر جو چاہییں وہ پڑھیں:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### ویلیو میں رکھے میٹا ڈیٹا پر کوئری {#querying-embedded-metadata}

ریکارڈ کے ریپر کے `metadata` اور بائٹس میں `size` پر کوئری **نہیں** ہو سکتی۔ ان جیسی چیزوں سے چھاننا ہو تو انہیں ویلیو میں عام فیلڈز بنا کر رکھیں اور سادہ نام سے کوئری کریں:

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

## کوئری کے آپشنز {#query-options}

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

## عملی مثالیں {#real-world-examples}

### صارفین سنبھالنا {#user-management}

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

### پروڈکٹس کی فہرست {#product-catalog}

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

### اینالیٹکس اور رپورٹس {#analytics--reporting}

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

## کارکردگی بہتر کرنا {#performance-optimization}

### اسٹوریج کا انتخاب {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### کوئری بہتر کرنا {#query-optimization}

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

### کوئری کے نتائج کیش کرنا {#caching-query-results}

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

## حدود {#limitations}

1. **joins نہیں**: مختلف کیز کا ڈیٹا جوڑا نہیں جا سکتا
2. **جمع کا حساب نہیں**: sum،‏ avg یا count نہیں ہے
3. **میموری کی حد**: بہت سے نتائج کارکردگی پر اثر ڈال سکتے ہیں
4. **انڈیکس نہیں**: ہر کوئری اسٹور کا ہر ریکارڈ پڑھ کر ڈی کوڈ کرتی ہے

## اچھے طریقے {#best-practices}

1. **کیز پر سابقے رکھیں**: جہاں ہو سکے، کی کے پیٹرن سے چھانیں
2. **نتائج محدود رکھیں**: ڈیٹا زیادہ ہو تو ہمیشہ حد لگائیں
3. **کی سے پڑھیں**: کی پہلے سے معلوم ہو تو `get()` استعمال کریں
4. **نتائج کیش کریں**: مناسب ہو تو کوئری کے نتائج کیش کریں
5. **کارکردگی جانچیں**: زیادہ ڈیٹا پر کوئری کا وقت ناپیں

## یہ بھی دیکھیں {#see-also}

- [API حوالہ - کوئری](../../api/features/query.md)
- [اسٹوریج اڈاپٹرز](../../api/adapters/README.md)
- [اسٹوریج کا کام ناپیں](../../examples/performance.md)
