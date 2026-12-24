---
description: "حفظ القيم الحساسة في iOS Keychain أو بتشفير Android Keystore مع محوّل secure في Strata Storage: الإعداد والضبط والقيود."
---

# محوّل Secure Storage

تخزين القيم الحساسة عبر محوّل secure الأصلي في Strata Storage داخل تطبيق Capacitor.

## الإعداد {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

ينبغي استدعاء `registerCapacitorAdapters` قبل أول عملية أصلية. ولا تسجل أي محوّل أصلي عند العمل في المتصفح.

## الضبط والقيود {#configuration-and-limits}

يقبل `StrataConfig.adapters.secure` قيمة منطقية. ويدعم `StorageOptions` لكل عملية `storage` و`ttl` و`encrypt` وخيارات Strata الشائعة الأخرى. وهو **لا** يتيح إعداد إتاحة Keychain ولا اشتراط المصادقة الحيوية ولا نافذة مصادقة. فلا ينبغي الاعتماد على هذا المحوّل في مسار تأكيد بالمصادقة الحيوية.

ينبغي التعامل مع القيم المخزّنة كبيانات اعتماد: حصر المفاتيح في نطاق التطبيق، واستخدام TTL قصيرة حيث يناسب، وإزالتها عند تسجيل الخروج. يحتاج السلوك الأصلي والدوام إلى التحقق على أجهزة iOS وAndroid؛ التفاصيل في [دليل التحقق على الجهاز](../../../guides/platforms/device-verification.md).

## انظر أيضًا {#see-also}

- [دليل منصة Capacitor](../../../guides/platforms/capacitor.md)
- [دليل التشفير](../../../guides/features/encryption.md)
