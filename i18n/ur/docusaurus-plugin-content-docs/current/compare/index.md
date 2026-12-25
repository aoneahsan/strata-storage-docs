---
title: "Strata Storage پر منتقلی"
sidebar_label: "جائزہ"
description: "localForage،‏ Dexie.js، ‎@capacitor/preferences اور نو دیگر اسٹوریج لائبریریوں سے Strata Storage پر آنے کی قدم بہ قدم گائیڈز، تاریخ کے ساتھ حقائق سمیت۔"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Strata Storage پر منتقلی

نیچے کی ہر گائیڈ بتاتی ہے کہ اس لائبریری کی کون سی کال `storage.set()` اور اس کے ساتھیوں میں سے کس کے برابر ہے، موجودہ ڈیٹا کیسے کاپی ہوگا، اور کب منتقل ہونا ہی نہیں چاہیے۔ محدود کام کے لیے ان میں سے کئی لائبریریاں بہتر انتخاب ہیں۔

سب کی ترتیب ایک ہی ہے: پرانی لائبریری کے ساتھ Strata انسٹال کریں، ایک فلیگ کے پیچھے ایک بار کاپی کریں، اصل کیز واپس پڑھیں، پھر پرانی لائبریری بعد کی کسی ریلیز میں ہٹائیں تاکہ رول بیک کرنا پڑے تو ڈیٹا موجود ہو۔

| لائبریری | یہ کیا ہے | آخری جانچ |
|---|---|---|
| [localForage](./localforage.md) | براؤزر کے لیے اے سنکرونس کی/ویلیو اسٹور جو IndexedDB یا WebSQL میں لکھتا ہے، localStorage کو متبادل رکھتا ہے، اور جس کا API localStorage جیسا ہے۔ | 24 دسمبر 2026 |
| [idb-keyval](./idb-keyval.md) | IndexedDB پر بنا promise والا بہت چھوٹا کی/ویلیو اسٹور، جس میں get،‏ set،‏ del اور چند بیچ ہیلپرز ہیں۔ | 24 دسمبر 2026 |
| [Dexie.js](./dexie.md) | IndexedDB کی ریپر لائبریری، جس میں اسکیما، کوئریز اور اکٹھے کام ہیں، اور ساتھ میں Dexie Cloud نام کی اختیاری، قیمت والی سنک سروس۔ | 24 دسمبر 2026 |
| [store2](./store2.md) | localStorage اور sessionStorage پر چھوٹا سا ریپر، جو JSON سنبھالنا، namespaces اور صفحہ کھلا رہنے تک کی جگہ شامل کرتا ہے۔ | 24 دسمبر 2026 |
| [‎@capacitor/preferences](./capacitor-preferences.md) | سٹرنگ والے چھوٹے کی/ویلیو اسٹور کا سرکاری Capacitor پلگ اِن، جو iOS پر UserDefaults،‏ Android پر SharedPreferences اور ویب پر localStorage استعمال کرتا ہے۔ | 24 دسمبر 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | کمیونٹی کا Capacitor پلگ اِن، جو سٹرنگ کی شکل کے راز iOS Keychain اور Android Keystore پر مبنی SharedPreferences میں رکھتا ہے۔ | 24 دسمبر 2026 |
| [‎@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | محفوظ کی/ویلیو اسٹوریج کا Capacitor 9 پلگ اِن: iOS Keychain میں (اختیاری iCloud Keychain سنک کے ساتھ)، اور Android پر ایک ایپ فائل میں جو Android KeyStore کی کلید کے تحت AES-GCM سے انکرپٹ ہوتی ہے۔ | 24 دسمبر 2026 |
| [‎@capacitor-community/sqlite](./capacitor-community-sqlite.md) | نیٹو اور Electron کے SQLite ڈیٹابیسز کا کمیونٹی Capacitor پلگ اِن، نیٹو پر SQLCipher انکرپشن اور jeep-sqlite کے ذریعے ویب کی پرت کے ساتھ۔ | 24 دسمبر 2026 |
| [‎@ionic/storage](./ionic-storage.md) | localForage پر بنا Ionic کا کی/ویلیو اسٹوریج ہیلپر: IndexedDB اور localStorage ساتھ آتے ہیں، SQLite ایک الگ ڈرائیور سے، اور انکرپشن Ionic Secure Storage سے۔ | 24 دسمبر 2026 |
| [idb](./idb.md) | چھوٹی لائبریری جو IndexedDB کا API ہی promises اور استعمال کی آسانیوں کے ساتھ دیتی ہے، نئے براؤزرز کے لیے۔ | 24 دسمبر 2026 |
| [unstorage](./unstorage.md) | UnJS کی ہر جگہ چلنے والی کی/ویلیو پرت، جس میں میموری، فائل سسٹم، براؤزر اسٹوریج، Capacitor Preferences، ڈیٹابیسز اور کلاؤڈ object stores کے ڈرائیور جوڑے جا سکتے ہیں۔ | 24 دسمبر 2026 |
| [js-cookie](./js-cookie.md) | cookies کو ان کے attributes سمیت پڑھنے، لکھنے اور مٹانے کے لیے کلائنٹ کی طرف کا چھوٹا JavaScript API۔ | 24 دسمبر 2026 |

ہر گائیڈ کے حقائق اسی لائبریری کے اپنے صفحات اور npm رجسٹری سے لیے گئے ہیں، اور ہر ایک کے ساتھ ذریعہ اور تاریخ درج ہے۔ مرکزی سائٹ کے [موازنے کے صفحات](https://stratastorage.aoneahsan.com/compare) یہی حقائق آمنے سامنے دکھاتے ہیں۔
