---
description: "ज़रूरत के हिसाब से Strata Storage के उदाहरण: बुनियादी कॉल, एन्क्रिप्शन और TTL जैसे फ़ीचर, वेब और नेटिव प्लैटफ़ॉर्म, फ़्रेमवर्क और असली ऐप के पैटर्न।"
---

# Strata Storage के उदाहरण

यहाँ अलग-अलग स्थितियों में Strata Storage इस्तेमाल करने के काम के उदाहरण हैं।

## बुनियादी उदाहरण {#basic-examples}

- [बुनियादी इस्तेमाल](./basic-usage.md) - get/set के आसान काम
- [कॉन्फ़िगरेशन](./configuration.md) - कॉन्फ़िगरेशन के अलग-अलग विकल्प
- [एरर संभालना](./error-handling.md) - स्टोरेज के एरर संभालना

## फ़ीचर के उदाहरण {#feature-examples}

- [एन्क्रिप्शन](./encryption.md) - डेटा सुरक्षित रखना
- [कम्प्रेशन](./compression.md) - डेटा कम्प्रेस करने के उदाहरण
- [TTL/समय-सीमा](./ttl-expiration.md) - अपने आप ख़त्म होने वाला डेटा
- [टैब के बीच सिंक](./cross-tab-sync.md) - कई टैब को एक साथ रखना
- [क्वेरी](./queries.md) - डेटा पर उन्नत क्वेरी
- [माइग्रेशन](./migrations.md) - डेटा माइग्रेट करने के उदाहरण

## प्लैटफ़ॉर्म के उदाहरण {#platform-examples}

- [वेब ऐप](./web-app.md) - ब्राउज़र में इस्तेमाल
- [React Native](./react-native.md) - पैकेज के सपोर्ट की हद और दूसरे विकल्प
- [Capacitor ऐप](./capacitor-app.md) - Capacitor प्लगइन का इस्तेमाल
- [Ionic ऐप](./ionic-app.md) - Ionic फ़्रेमवर्क के साथ

## फ़्रेमवर्क के उदाहरण {#framework-examples}

- [React Hooks](./react-hooks.md) - React के साथ इस्तेमाल
- [Vue कंपोज़ेबल](./vue-composables.md) - Vue 3 के साथ
- [Angular सर्विस](./angular-services.md) - Angular के साथ

## उन्नत उदाहरण {#advanced-examples}

- [कई स्टोरेज](./multi-storage.md) - एक साथ कई तरह के स्टोरेज
- [परफ़ॉर्मेंस बेहतर करना](./performance.md) - रफ़्तार बढ़ाना
- [ऑफ़लाइन सपोर्ट](./offline-support.md) - पहले ऑफ़लाइन चलने वाले ऐप बनाना
- [डेटा सिंक](./data-sync.md) - बैकएंड के साथ सिंक

## असली उदाहरण {#real-world-examples}

- [यूज़र का साइन इन](./user-auth.md) - सर्वर के पास रहने वाले सेशन और लोकल UI की स्थिति
- [शॉपिंग कार्ट](./shopping-cart.md) - ऑनलाइन दुकान का कार्ट संभालना
- [फ़ॉर्म का डेटा बनाए रखना](./form-persistence.md) - अधूरा भरा फ़ॉर्म सहेजना
- [कैश संभालना](./cache-management.md) - API के जवाब कैश करना
- [एनालिटिक्स](./analytics.md) - एनालिटिक्स का डेटा रखना

## उदाहरण चलाना {#running-examples}

कुछ पेजों पर पूरे कोड हैं; कुछ में ऐप के काम का एक हिस्सा है, जिसके लिए आपका अपना डेटा, सर्वर या फ़्रेमवर्क का सेटअप चाहिए। ब्राउज़र में लिखकर वापस पढ़ने वाले जाँचे हुए उदाहरण से शुरू करें:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

पूरा ऐप देखना हो, तो रिपॉज़िटरी में [डेमो ऐप](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) देखें।
