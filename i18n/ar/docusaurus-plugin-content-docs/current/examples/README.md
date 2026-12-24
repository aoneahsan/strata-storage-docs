---
description: "أمثلة Strata Storage مجمّعة حسب الحاجة: استدعاءات أساسية، وميزات مثل التشفير وTTL، ومنصات الويب والأصلي، وأطر العمل، وأنماط واقعية."
---

# أمثلة Strata Storage

أمثلة عملية على استخدام Strata Storage في حالات مختلفة.

## أمثلة أساسية {#basic-examples}

- [الاستخدام الأساسي](./basic-usage.md) - عمليات get/set بسيطة
- [الإعدادات](./configuration.md) - خيارات ضبط متنوعة
- [معالجة الأخطاء](./error-handling.md) - التعامل مع أخطاء التخزين

## أمثلة الميزات {#feature-examples}

- [التشفير](./encryption.md) - تخزين آمن للبيانات
- [الضغط](./compression.md) - أمثلة على ضغط البيانات
- [TTL ومدة الصلاحية](./ttl-expiration.md) - بيانات تنتهي صلاحيتها تلقائيًا
- [المزامنة بين علامات التبويب](./cross-tab-sync.md) - المزامنة عبر عدة علامات تبويب
- [الاستعلامات](./queries.md) - استعلامات متقدمة في البيانات
- [عمليات الترحيل](./migrations.md) - أمثلة على ترحيل البيانات

## أمثلة المنصات {#platform-examples}

- [تطبيق ويب](./web-app.md) - الاستخدام في المتصفح
- [React Native](./react-native.md) - حدود دعم الحزمة والبدائل
- [تطبيق Capacitor](./capacitor-app.md) - استخدام إضافة Capacitor
- [تطبيق Ionic](./ionic-app.md) - التكامل مع إطار Ionic

## أمثلة أطر العمل {#framework-examples}

- [خطافات React](./react-hooks.md) - استخدام التكامل مع React
- [دوال Vue التركيبية](./vue-composables.md) - التكامل مع Vue 3
- [خدمات Angular](./angular-services.md) - التكامل مع Angular

## أمثلة متقدمة {#advanced-examples}

- [تعدد أماكن التخزين](./multi-storage.md) - استخدام عدة أنواع تخزين
- [تحسين الأداء](./performance.md) - التحسين من أجل السرعة
- [دعم العمل دون اتصال](./offline-support.md) - بناء تطبيقات تعمل دون اتصال أولًا
- [مزامنة البيانات](./data-sync.md) - المزامنة مع الخادم

## أمثلة واقعية {#real-world-examples}

- [مصادقة المستخدم](./user-auth.md) - جلسات يملكها الخادم وحالة واجهة محلية
- [عربة التسوق](./shopping-cart.md) - إدارة عربة متجر إلكتروني
- [حفظ بيانات النماذج](./form-persistence.md) - حفظ التقدم في النموذج
- [إدارة التخزين المؤقت](./cache-management.md) - تخزين ردود API مؤقتًا
- [تتبع التحليلات](./analytics.md) - تخزين بيانات التحليلات

## تشغيل الأمثلة {#running-examples}

تعرض بعض الصفحات مقتطفات كاملة؛ وتعرض أخرى جزءًا من مسار في التطبيق ويلزمها بيانات أو خادم أو إعداد إطار عمل من عند المستخدم. تكون البداية بمثال الكتابة ثم القراءة في المتصفح، وقد جرى التحقق منه:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

لتطبيق كامل، يوجد [التطبيق التجريبي](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) في المستودع.
