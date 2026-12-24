---
title: "فارم کا ڈرافٹ برقرار رکھیں"
topics: [examples, forms]
description: "Strata Storage سے فارم کا چھوٹا ڈرافٹ محفوظ کریں، واپس لائیں اور ہٹائیں، محفوظ کرنے کا وقت طے کریں، اور پاس ورڈ اور ادائیگی کی تفصیل ڈرافٹ سے باہر رکھیں۔"
---

# فارم کا ڈرافٹ برقرار رکھیں

مقامی ڈرافٹ ری لوڈ کے بعد چھوٹے ٹیکسٹ فیلڈز واپس لا سکتا ہے۔ یہ نہ فارم جمع کرواتا ہے، نہ فائلیں سرور پر رکھتا ہے۔ پاس ورڈ، ادائیگی کی تفصیل اور دوسرے حساس فیلڈز براؤزر کے ڈرافٹ میں نہ رکھیں۔

- [ڈرافٹ کے کام](#draft)
- [محفوظ کرنے کا وقت طے کریں](#schedule)
- [ریکوری کی حد](#boundary)

<a id="draft"></a>
## 📝 ڈرافٹ کے کام {#draft}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'profile-form' });
const draftOptions = { storage: 'localStorage' as const };

type Fields = { displayName: string; bio: string };
type Draft = { fields: Fields; updatedAt: number };

async function saveDraft(fields: Fields): Promise<void> {
  await storage.set('draft', {
    fields,
    updatedAt: Date.now(),
  } satisfies Draft, draftOptions);
}

async function loadDraft(): Promise<Draft | null> {
  return storage.get<Draft>('draft', draftOptions);
}

async function discardDraft(): Promise<void> {
  await storage.remove('draft', draftOptions);
}
```

فارم کے فیلڈز بھرنے سے پہلے `loadDraft()` کال کریں۔ `null` کا مطلب ہے کہ کوئی ڈرافٹ محفوظ نہیں ہے۔ صارف کو یہ بتانے سے پہلے کہ ڈرافٹ محفوظ ہو گیا، `saveDraft()` کے مکمل ہونے کا انتظار کریں۔

<a id="schedule"></a>
## ⏱️ محفوظ کرنے کا وقت طے کریں {#schedule}

```typescript
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<void> = Promise.resolve();

function scheduleDraftSave(
  fields: Fields,
  onFailure: (error: unknown) => void,
): void {
  clearTimeout(saveTimer);
  const snapshot = { ...fields };
  saveTimer = setTimeout(() => {
    writes = writes.then(() => saveDraft(snapshot)).catch(onFailure);
  }, 500);
}

function stopDraftAutoSave(): void {
  clearTimeout(saveTimer);
}
```

فیلڈ بدلنے پر `scheduleDraftSave()` اور فارم بند ہونے پر `stopDraftAutoSave()` کال کریں۔ قطار والا Promise لکھائیوں کو ایک کے بعد ایک چلاتا ہے، تاکہ پرانا ڈرافٹ نئے کے بعد نہ لکھا جائے۔ لکھائی پھر بھی ناکام ہو سکتی ہے؛ ایسے میں فارم سامنے رکھیں اور کامیابی دکھانے کے بجائے دوبارہ کوشش کا بٹن دیں۔

<a id="boundary"></a>
## ⚠️ ریکوری کی حد {#boundary}

`localStorage` کا کوٹہ اور دستیابی ہر براؤزر میں مختلف ہے۔ ری لوڈ کے بعد اور لکھائی ناکام ہونے کے بعد ڈرافٹ کا واپس آنا جانچیں۔ فارم جمع ہونے کی تصدیق آپ کا سرور کرتا ہے، اور فائل اپ لوڈ کو سرور کی دی ہوئی اپنی اپ لوڈ ID اور دوبارہ کوشش کا طریقہ چاہیے؛ صرف محفوظ فیصد سے بائٹس وہیں سے شروع نہیں ہو سکتے۔
