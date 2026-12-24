---
title: "React Native का सपोर्ट"
topics: [react-native, capacitor]
description: "Strata Storage के नेटिव अडैप्टर React Native में क्यों नहीं चलते: उन्हें Capacitor के प्लगइन और रनटाइम चाहिए। React Native ऐप इसकी जगह क्या कर सकता है।"
---

# React Native का सपोर्ट

Strata Storage, React Native के लिए स्टोरेज अडैप्टर रजिस्टर नहीं करता। `strata-storage/capacitor` से एक्सपोर्ट होने वाले नेटिव अडैप्टर Capacitor प्लगइन इस्तेमाल करते हैं और उन्हें Capacitor रनटाइम चाहिए। `defaultStorages` में `secure`, `sqlite` या `preferences` लिख देने से React Native ऐप उन्हें इस्तेमाल नहीं कर सकता।

वेब या Capacitor ऐप के लिए [Capacitor का उदाहरण](./capacitor-app.md) और [प्लैटफ़ॉर्म गाइड](../guides/platforms/capacitor.md) देखें। React Native के लिए ऐसी स्टोरेज लाइब्रेरी लें जिसके अडैप्टर उसी रनटाइम के लिए बने हों। यह पैकेज React Native के साथ चलने या बायोमेट्रिक विकल्प का कोई दावा नहीं करता।
