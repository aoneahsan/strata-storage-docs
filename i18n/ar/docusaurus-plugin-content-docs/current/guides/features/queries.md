---
title: "دليل الاستعلام: تصفية القيم المخزّنة"
description: "تصفية القيم المخزّنة بشروط بأسلوب MongoDB في Strata Storage على أسماء الحقول المجردة: المعاملات، وخيارات الاستعلام، وحدود الاستعلام المحلي."
sidebar_label: "دليل الاستعلام"
---

# دليل الاستعلام

استخدام استعلامات شبيهة بـ MongoDB للبحث في البيانات وتصفيتها في Strata Storage.

## نظرة عامة {#overview}

يوفر Strata Storage محرك استعلام قويًا يدعم التصفية المركبة، بصياغة تشبه استعلامات MongoDB.

> **مهم: يطابق الاستعلام القيمة المخزّنة باسم الحقل المجرد.** تقيّم `storage.query(condition)` كل شرط على **القيمة بعد فك ترميزها** باستخدام أسماء حقول **مجردة** (وبالنقاط للحقول المتداخلة). **لا** تُضاف البادئة `value.` إلى الحقول؛ فالشرط `{ 'value.age': 18 }` لا يطابق شيئًا.
>
> **غلاف** السجل ليس هو القيمة، فلا يمكن الاستعلام عن بياناته الوصفية: لا يمكن أن تصفّي `query()` حسب **مفتاح** التخزين ولا **الوسوم** الممررة إلى `set(key, value, { tags })` ولا الطوابع الزمنية `created` / `updated` / `expires`. ولاختيار سجلات من نوع معيّن، يُخزَّن في القيمة حقل مميِّز (مثل `type: 'user'`) ويُستعلم عنه؛ وللعمليات الجماعية حسب الوسم، تُستخدم `clear({ tags })`. (أما خاصية اسمها `tags` *داخل القيمة نفسها* فيمكن طبعًا الاستعلام عنها بـ `{ tags: ... }`.)

## البدء السريع {#quick-start}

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

## صياغة الاستعلام {#query-syntax}

### استعلامات أساسية {#basic-queries}

```typescript
// Exact match
await storage.query({ name: 'John' });

// Multiple conditions (implicit AND)
await storage.query({
  age: { $gte: 18 },
  city: 'New York'
});
```

### معاملات المقارنة {#comparison-operators}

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

### معاملات النصوص {#string-operators}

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

### معاملات المصفوفات {#array-operators}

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

### المعاملات المنطقية {#logical-operators}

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

### استعلامات التواريخ {#date-queries}

```typescript
// Date comparisons run against timestamp fields you store ON the value.
// (The wrapper's created / updated / expires timestamps are NOT queryable.)
await storage.query({
  createdAt: { $gt: new Date('2024-01-01').getTime() },
  updatedAt: { $lt: Date.now() - 86400000 } // 24 hours ago
});
```

## استعلامات متقدمة {#advanced-queries}

### استعلامات الكائنات المتداخلة {#nested-object-queries}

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

### التصفية حسب المفتاح {#filtering-by-key}

تطابق `query()` **القيمة** المخزّنة لا **مفتاح** التخزين؛ فالشرط `{ key: { $regex: ... } }` يستعلم عن خاصية اسمها `key` داخل القيمة (وهذا ليس المقصود في الغالب). للاختيار حسب المفتاح، تُسرد المفاتيح وتُصفّى في الشيفرة، ثم يُقرأ المطلوب منها:

```typescript
// Filter keys by pattern (query() cannot do this)
const userKeys = (await storage.keys()).filter((k) => k.startsWith('user:'));
const users = await Promise.all(userKeys.map((k) => storage.get(k)));

// Better: store a discriminator field on the value and query it
await storage.set('user:1', { type: 'user', name: 'John', status: 'active' });
const activeUsers = await storage.query({ type: 'user', status: 'active' });
```

### الاستعلام عن بيانات وصفية مضمّنة {#querying-embedded-metadata}

لا يمكن الاستعلام عن `metadata` في غلاف السجل ولا عن حجمه `size` بالبايت. وعند الحاجة إلى التصفية بهذه السمات، تُضمَّن كحقول عادية في القيمة ويُستعلم عنها باسمها المجرد:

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

## خيارات الاستعلام {#query-options}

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

## أمثلة واقعية {#real-world-examples}

### إدارة المستخدمين {#user-management}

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

### كتالوج المنتجات {#product-catalog}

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

### التحليلات والتقارير {#analytics--reporting}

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

## تحسين الأداء {#performance-optimization}

### اختيار مكان التخزين {#storage-choice}

```typescript
// Choose IndexedDB for persistence; query() still scans stored values.
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory']
});
```

### تحسين الاستعلام {#query-optimization}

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

### تخزين نتائج الاستعلام مؤقتًا {#caching-query-results}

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

## القيود {#limitations}

1. **لا عمليات ربط**: لا يمكن ربط البيانات بين المفاتيح
2. **لا تجميع**: لا عمليات sum أو avg أو count
3. **قيود الذاكرة**: قد تؤثر مجموعات النتائج الكبيرة في الأداء
4. **لا فهارس**: يقرأ كل استعلام كل سجل في المخزن ويفك ترميزه

## أفضل الممارسات {#best-practices}

1. **استخدام بادئات المفاتيح**: التصفية حسب نمط المفتاح حيث أمكن
2. **تحديد النتائج**: استخدام حد دائمًا مع مجموعات البيانات الكبيرة
3. **القراءة بالمفتاح**: استخدام `get()` عندما يكون المفتاح معروفًا
4. **تخزين النتائج مؤقتًا**: حفظ نتائج الاستعلام حيث يناسب ذلك
5. **اختبار الأداء**: قياس الاستعلامات على مجموعات بيانات كبيرة

## انظر أيضًا {#see-also}

- [مرجع API - الاستعلام](../../api/features/query.md)
- [محوّلات التخزين](../../api/adapters/README.md)
- [قياس عمل التخزين](../../examples/performance.md)
