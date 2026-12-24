---
title: "دليل منصة iOS"
topics: [ios, capacitor]
description: "Strata Storage على iOS: تثبيت إضافة Capacitor وإعدادها، والاختيار بين UserDefaults وKeychain وSQLite والملفات، والتحقق من القراءة على جهاز حقيقي."
---

# دليل منصة iOS

توفر إضافة Capacitor في Strata Storage محوّلات `preferences` ‏(UserDefaults) و`secure` ‏(Keychain) و`sqlite` و`filesystem` على iOS.

يستهدف Strata Storage 5.x ‏Capacitor 9 وiOS 16 أو أحدث.

## التثبيت {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

## الإعداد الأصلي {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

لا تسجل الدالة المساعدة المحوّلات الأصلية إلا داخل تطبيق Capacitor. ويُستخدم مثيل `storage` المجهّز في التطبيق كله.

## خيارات التخزين {#storage-choices}

| المحوّل | يُستخدم لـ | الحد |
|---|---|---|
| `preferences` | إعدادات التطبيق الصغيرة | غير مشفّر؛ ولا خيار لمزامنة iCloud في `StrataConfig` |
| `secure` | بيانات مفتاح/قيمة حساسة | لا خيار لنافذة مصادقة حيوية ولا لإتاحة Keychain في `StorageOptions` |
| `sqlite` | مجموعات مفتاح/قيمة منظمة أكبر | لا توجد في `Strata` على المستوى الأعلى واجهة `transaction()` ذرية |
| `filesystem` | قيم JSON محفوظة في ملفات | المجلد ثابت يحدده المحوّل الأصلي |

تتضمن تعريفات إضافة Capacitor دوال منخفضة المستوى لـ Keychain وUserDefaults، لكن خيارات محوّلات `Strata` لا تتيح App Groups ولا اشتراط المصادقة الحيوية ولا مزامنة iCloud ولا مجلدًا لكل استدعاء. وإذا احتاج التطبيق إلى أحد هذه السلوكيات، يُستخدم تكامل أصلي منفصل ومتحقق منه.

## التحقق {#verification}

تُشغَّل [مصفوفة الأجهزة الأصلية](./device-verification.md) على محاكٍ أو جهاز. وتُفحص القيم بعد إغلاق التطبيق إجباريًا وإعادة تشغيله، ثم يُتأكد من مسار التخزين الأصلي الذي يستخدمه كل محوّل. ولا يمكن لاختبار في المتصفح إثبات دوام Keychain أو UserDefaults أو SQLite أو filesystem.

## انظر أيضًا {#see-also}

- [دليل Capacitor](./capacitor.md)
- [محوّل SQLite](../../api/adapters/capacitor/sqlite.md)
- [محوّل Secure](../../api/adapters/capacitor/secure.md)
