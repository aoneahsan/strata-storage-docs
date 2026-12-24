---
title: "Strata Storage पर आना"
sidebar_label: "एक नज़र में"
description: "localForage, Dexie.js, @capacitor/preferences और नौ अन्य स्टोरेज लाइब्रेरी से Strata Storage पर आने की क़दम-दर-क़दम गाइड, तारीख़ वाले तथ्यों के साथ।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Strata Storage पर आना

नीचे की हर गाइड दिखाती है कि किसी लाइब्रेरी की कॉल `storage.set()` जैसी कॉल में कैसे बदलती हैं और पहले से रखा डेटा कैसे कॉपी करें, और यह भी बताती है कि कब बदलना ही नहीं चाहिए। किसी सीमित काम के लिए इनमें से कई लाइब्रेरी बेहतर हैं।

सबका क्रम एक ही है: पुरानी लाइब्रेरी के साथ-साथ Strata इंस्टॉल करें, फ़्लैग लगाकर एक बार कॉपी करें, असली कीज़ वापस पढ़ें, फिर पुरानी लाइब्रेरी बाद की किसी रिलीज़ में हटाएँ, ताकि पिछले वर्शन पर लौटना पड़े तो उसका डेटा वहीं मिले।

| लाइब्रेरी | यह क्या है | आख़िरी जाँच |
|---|---|---|
| [localForage](./localforage.md) | ब्राउज़र के लिए एसिंक्रोनस की-वैल्यू स्टोर, जो IndexedDB या WebSQL में लिखता है और फ़ॉलबैक में localStorage इस्तेमाल करता है। इसका API localStorage जैसा है। | 24 दिसंबर 2026 |
| [idb-keyval](./idb-keyval.md) | IndexedDB के ऊपर बहुत छोटा, promise पर आधारित की-वैल्यू स्टोर, जिसमें get, set, del और बैच के कुछ हेल्पर हैं। | 24 दिसंबर 2026 |
| [Dexie.js](./dexie.md) | IndexedDB की रैपर लाइब्रेरी, जिसमें स्कीमा, क्वेरी और एक साथ कई रिकॉर्ड पर काम हैं; साथ में Dexie Cloud नाम की वैकल्पिक पेड सिंक सर्विस है। | 24 दिसंबर 2026 |
| [store2](./store2.md) | localStorage और sessionStorage पर छोटा रैपर, जो JSON संभालना, namespace और सिर्फ़ पेज खुला रहने तक की जगह जोड़ता है। | 24 दिसंबर 2026 |
| [@capacitor/preferences](./capacitor-preferences.md) | छोटे स्ट्रिंग की-वैल्यू स्टोर के लिए Capacitor का आधिकारिक प्लगइन, जो iOS पर UserDefaults, Android पर SharedPreferences और वेब पर localStorage इस्तेमाल करता है। | 24 दिसंबर 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | कम्युनिटी का Capacitor प्लगइन, जो गुप्त स्ट्रिंग iOS Keychain और Android के Keystore पर आधारित SharedPreferences में रखता है। | 24 दिसंबर 2026 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | सुरक्षित की-वैल्यू स्टोरेज के लिए Capacitor 9 प्लगइन: iOS पर Keychain (iCloud Keychain सिंक वैकल्पिक), और Android पर ऐप की एक फ़ाइल, जो Android KeyStore की कुंजी से AES-GCM में एन्क्रिप्ट होती है। | 24 दिसंबर 2026 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | नेटिव और Electron SQLite डेटाबेस के लिए कम्युनिटी का Capacitor प्लगइन, जिसमें नेटिव पर SQLCipher एन्क्रिप्शन और jeep-sqlite के ज़रिए वेब लेयर है। | 24 दिसंबर 2026 |
| [@ionic/storage](./ionic-storage.md) | localForage पर बना Ionic का की-वैल्यू स्टोरेज हेल्पर: IndexedDB और localStorage सीधे मिलते हैं, SQLite अलग ड्राइवर से और एन्क्रिप्शन Ionic Secure Storage से। | 24 दिसंबर 2026 |
| [idb](./idb.md) | छोटी लाइब्रेरी, जो आधुनिक ब्राउज़र के लिए IndexedDB के API को promise और इस्तेमाल आसान करने वाले सुधारों के साथ वैसा ही रखती है। | 24 दिसंबर 2026 |
| [unstorage](./unstorage.md) | UnJS की यूनिवर्सल की-वैल्यू लेयर, जिसमें मेमोरी, फ़ाइल सिस्टम, ब्राउज़र स्टोरेज, Capacitor Preferences, डेटाबेस और क्लाउड ऑब्जेक्ट स्टोर के ड्राइवर माउंट होते हैं। | 24 दिसंबर 2026 |
| [js-cookie](./js-cookie.md) | छोटा क्लाइंट-साइड JavaScript API, जो cookies को उनके एट्रिब्यूट के साथ पढ़ता, लिखता और हटाता है। | 24 दिसंबर 2026 |

हर गाइड के तथ्य उसी लाइब्रेरी के अपने पेजों और npm रजिस्ट्री से हैं, और हर तथ्य के साथ स्रोत और तारीख़ है। मुख्य साइट के [तुलना वाले पेज](https://stratastorage.aoneahsan.com/compare) यही तथ्य आमने-सामने रखते हैं।
