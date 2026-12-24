---
description: "مثيل Strata Storage لتطبيق Capacitor: تسجيل المحوّلات الأصلية، واختيار مخزن لكل منصة، وحفظ حالة التطبيق، واختباره على هاتف iOS أو Android."
---

# أمثلة تطبيق Capacitor

يستطيع تطبيق Capacitor استخدام استدعاءات `set()` و`get()` نفسها على الويب وiOS وAndroid بعد تسجيل المحوّلات الأصلية. نسخة المتصفح تختبر محوّلات الويب؛ أما الدوام على المستوى الأصلي فيحتاج إلى اختبار على جهاز.

## إعداد Capacitor الأساسي {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

يُنشأ هذا المثيل مرة واحدة في مسار بدء التطبيق ويُشارك مع الشاشات. وتُستدعى `registerCapacitorAdapters()` قبل أول عملية أصلية.

## التخزين حسب المنصة {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

نوع التخزين الأصلي المحدد صراحةً غير متاح في متصفح عادي. ينبغي اختيار بديل احتياطي للمتصفح في الشيفرة المشتركة، والتحقق من التوفر الأصلي ومن كتابة ثم قراءة على الجهازين.

## المصادقة الحيوية {#biometric-authentication}

لا يوفر محوّل `secure` في Strata نافذة مصادقة حيوية ولا خيار `biometricOnly`. وإذا احتاج التطبيق المضيف إلى فحص حيوي، فعليه اختيار آلية مصادقة منفصلة والتحقق منها. ولا يضمن ذلك الفحص أن تبقى القيمة المكتوبة عبر Strata مشروطة بالمصادقة الحيوية في القراءات اللاحقة.

## حفظ حالة التطبيق {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

يُستخدم [دليل التحقق على الجهاز](../guides/platforms/device-verification.md) لاختبار بقاء البيانات بعد إعادة التشغيل واختبار كل محوّل. ولا يغني حدث حالة التطبيق عن انتظار اكتمال الكتابة عندما يجب أن تكون البيانات متينة.

## انظر أيضًا {#see-also}

- [دليل منصة Capacitor](../guides/platforms/capacitor.md)
- [مرجع المحوّلات الأصلية](../api/adapters/README.md)
