---
description: "أمثلة التشفير في Strata Storage: تفعيل AES-GCM على المثيل، وتشفير المفاتيح التي تحتاجه فقط، وإدارة كلمات المرور وقت التشغيل، والممارسات الجيدة."
---

# أمثلة تشفير متقدمة

لا يعمل مدير التشفير في Strata إلا عندما يكون لدى المثيل `encryption.enabled: true`. ولا يفعّل `encrypt: true` التشفير على مثيل بلا هذا الإعداد. تستخدم هذه الأمثلة الواجهة غير المتزامنة وكلمة مرور يوفرها التطبيق المستدعي.

## تشفير أساسي {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

لا ينبغي وضع كلمة مرور حقيقية في الشيفرة المصدرية ولا حفظها بجوار النص المشفّر.

## خيارات الضبط {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

تولّد الحزمة salt وIV جديدين لكل كتابة مشفّرة. وليس `keySize` ولا `salt` حرفي من خيارات الإعدادات. ينبغي الاحتفاظ بكلمة مرور المستخدم نفسها للقراءات اللاحقة؛ ويحمل كل سجل salt وعدد التكرارات اللازمين لفك التشفير.

## تشفير حسب المنصة {#platform-specific-encryption}

يعمل التشفير بـ Web Crypto عبر مثيل Strata المضبوط. ويمكن لتطبيق Capacitor بدلًا من ذلك استخدام محوّل `secure` الأصلي بعد تسجيله:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

يحتاج السلوك الأصلي إلى التحقق على أجهزة iOS وAndroid. ولا تتيح هذه الواجهة نافذة مصادقة حيوية ولا ضبط إتاحة Keychain لكل استدعاء.

## تشفير انتقائي {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

المثيل المضبوط للتشفير يشفّر كل كتابة افتراضيًا، فالقيمة المراد تركها بلا تشفير تحتاج إلى `encrypt: false`.

## إدارة المفاتيح {#key-management}

يجب توفير كلمة المرور من جديد لقراءة قيمة مشفّرة. وإذا فقدها التطبيق، فلا يستطيع Strata فك تشفير تلك القيمة. ينبغي أن يتولى مسار الحساب أو المستخدم استرداد كلمة المرور؛ فالحزمة لا تقدم خدمة لحفظ المفاتيح.

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## أمثلة واقعية {#real-world-examples}

لمسودة خاصة، يُختار مكان تخزين فيه مساحة كافية ومدة صلاحية مناسبة:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

لا ينبغي تخزين رقم بطاقة أو سر مصادقة للخادم لمجرد وجود خيار تشفير محلي. تبقى هذه المسارات لدى الخدمة التي تملكها.

## أفضل الممارسات {#best-practices}

- تفعيل التشفير على المثيل قبل أول كتابة مشفّرة.
- استخدام الواجهة غير المتزامنة؛ فالقراءة والكتابة المتزامنتان لا تستطيعان التشفير ولا فكه.
- توفير كلمة المرور وحمايتها خارج الحزمة.
- التحقق من كتابة ثم قراءة على كل منصة مقصودة.
- استخدام محوّل `secure` الأصلي لبيانات الاعتماد المحفوظة على الجهاز بعد اختبار مساره الأصلي فقط.

## انظر أيضًا {#see-also}

- [دليل التشفير](../../guides/features/encryption.md)
- [واجهة التشفير](../../api/features/encryption.md)
- [أمثلة تشفير أساسية](../encryption.md)
