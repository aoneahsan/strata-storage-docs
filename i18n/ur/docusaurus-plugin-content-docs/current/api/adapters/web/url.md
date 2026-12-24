---
title: "شیئر کی جا سکنے والی UI حالت کے لیے URL اڈاپٹر"
sidebar_label: "URL اڈاپٹر"
description: "Strata Storage کے url اڈاپٹر سے شیئر کی جا سکنے والی UI حالت صفحے کے URL میں رکھیں: کوئری یا hash موڈ، نیویگیشن پر ردِعمل، آپشنز اور اسے کب چنیں۔"
---
# URL اڈاپٹر

حالت کو صفحے کے URL میں رکھتا ہے: ایسی UI حالت جسے شیئر اور بُک مارک کیا جا سکے اور جو ری لوڈ کے بعد بھی رہے۔

## جائزہ {#overview}

URL اڈاپٹر (`URLAdapter`، اسٹوریج کی قسم `'url'`) ہر کی کو URL کے پیرامیٹر کے طور پر رکھتا ہے، یا تو کوئری سٹرنگ میں (`?strata.tab=pending`) یا hash والے حصے میں (`#strata.tab=pending`)۔ یہ چھوٹی، JSON میں بدلی جا سکنے والی UI حالت کے لیے بنا ہے، جسے ری لوڈ کے بعد بھی رہنا ہو اور نیویگیشن کے ساتھ آنا جانا ہو: کھلا ٹیب، فلٹرز، صفحہ نمبر، چنی ہوئی چیز۔ `2.5.0` میں شامل ہوا۔

URL تک رسائی فطری طور پر سنکرونس ہے، اس لیے یہ اڈاپٹر [سنکرونس API](../../core/strata.md#synchronous-api) کے ساتھ چلتا ہے۔ یہ `popstate` (کوئری موڈ) یا `hashchange` (hash موڈ) بھی سنتا ہے، اس لیے آگے پیچھے جانے اور URL کو ہاتھ سے بدلنے کی خبر سبسکرائبرز کو `'remote'` تبدیلی کے طور پر ملتی ہے۔

### صلاحیتیں {#capabilities}

| خصوصیت | سپورٹ |
|---------|---------|
| پائیداری | ❌ نہیں (جب تک URL ہے، تبھی تک) |
| سنکرونس | ✅ ہاں |
| تبدیلی پر نظر | ✅ ہاں (`popstate` / `hashchange`) |
| تلاش | ✅ ہاں (کیز دیکھ کر) |
| فہرست بنانا | ✅ ہاں |
| گنجائش | URL میں عملاً ~2 KB |
| ٹیبز کے درمیان | ❌ نہیں |
| انکرپٹڈ | ❌ نہیں |
| ٹرانزیکشن سپورٹ | ❌ نہیں |

## استعمال {#usage}

URL اڈاپٹر ڈیفالٹ ویب سیٹ میں نہیں ہے، اس لیے اسے خود رجسٹر کریں:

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

## کنفیگریشن {#configuration}

رجسٹر کرنے سے پہلے اڈاپٹر کو براہِ راست کنفیگر کریں۔ `StrataConfig.adapters` میں `url` کا فیلڈ نہیں ہے۔

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### کنفیگریشن کے آپشنز {#configuration-options}

| آپشن | ٹائپ | ڈیفالٹ | مطلب |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | پیرامیٹرز کوئری سٹرنگ میں رکھنے ہیں یا hash والے حصے میں۔ |
| `prefix` | `string` | `'strata.'` | ہر پیرامیٹر کے نام پر سابقہ، تاکہ آپ کے اپنے کوئری پیرامیٹرز سے ٹکراؤ نہ ہو۔ |
| `history` | `'push'` \| `'replace'` | `'replace'` | ہر لکھائی پر براؤزر ہسٹری میں نیا اندراج شامل کریں، یا موجودہ اندراج بدلیں۔ |
| `maxLength` | `number` | `2000` | URL کی کل لمبائی (حروف) کے لیے نرم انتباہ کی حد۔ |

## خصوصیات {#features}

### نیویگیشن پر ردِعمل {#reacting-to-navigation}

URL جب آپ کے کوڈ کے باہر سے بدلتا ہے تو اڈاپٹر تبدیلی کا ایونٹ بھیجتا ہے: براؤزر میں آگے پیچھے جانا، یا ایڈریس بار میں تبدیلی۔ ان پر ردِعمل دینے کے لیے سبسکرائب کریں:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### کوئری اور hash موڈ {#query-vs-hash-mode}

کوئری موڈ (`?strata.tab=...`) ہر نیویگیشن پر سرور تک پہنچتا ہے اور ایسی حالت کے لیے اچھا ہے جسے SSR میں پڑھنا ہو۔ hash موڈ (`#strata.tab=...`) حالت کو مکمل طور پر کلائنٹ پر رکھتا ہے؛ یہ حصہ سرور کو کبھی نہیں بھیجا جاتا۔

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

## کہاں کام آتا ہے {#use-cases}

### 1. شیئر کیے جا سکنے والے فہرست کے فلٹرز {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. کھلا ٹیب، جو ری لوڈ کے بعد بھی رہے {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## حدود {#limitations}

حدود صاف صاف لکھی ہیں، تاکہ آپ درست جگہ چنیں:

- **لمبائی کی حد۔** URL کی عملی حدود ہوتی ہیں (کچھ براؤزرز اور سرورز میں تقریباً 2000 حروف)۔ یہ اڈاپٹر چھوٹی، سادہ، JSON میں بدلی جا سکنے والی حالت کے لیے ہے، بہت سے ڈیٹا کے لیے نہیں۔ `maxLength` سے لمبی لکھائی بھی ہو جاتی ہے، مگر debug میں انتباہ آتا ہے کہ کوئی اور اسٹوریج چنیں۔
- **سرور کو نظر آتا ہے۔** `'query'` موڈ میں ڈیٹا ہر نیویگیشن پر سرور کو جاتا ہے اور سرور، پراکسی اور ریفرر کے لاگز میں نظر آتا ہے۔ صرف کلائنٹ والی حالت کے لیے `'hash'` موڈ رکھیں۔ دونوں میں سے کسی موڈ میں راز URL میں نہ رکھیں۔
- **صرف براؤزر۔** براؤزر کے باہر (SSR/Node) `isAvailable()`، `false` لوٹاتا ہے اور اڈاپٹر چھوڑ دیا جاتا ہے۔
- **پائیدار نہیں۔** حالت تبھی تک ہے جب تک URL ہے۔ یہ مستقل اسٹوریج نہیں ہے؛ ویلیو کو URL سے زیادہ رہنا ہو تو ساتھ میں `localStorage` یا IndexedDB رکھیں۔
- **انکرپشن/کمپریشن نہیں۔** باقی سب جگہوں کی طرح انکرپٹ اور کمپریس کرنے کے لیے اے سنکرونس راستہ چاہیے؛ ویسے بھی URL اڈاپٹر میں بڑی یا حساس ویلیوز رکھنے کا مشورہ نہیں دیا جاتا۔

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز کا جائزہ](../README.md)
- [سنکرونس API](../../core/strata.md#synchronous-api): `await` کے بغیر URL پڑھیں اور لکھیں
- [LocalStorage اڈاپٹر](./localstorage.md): صرف کلائنٹ پر رہنے والی پائیدار اسٹوریج
- [Cookie اڈاپٹر](./cookies.md): چھوٹی اسٹوریج، جسے سرور پڑھ سکے
