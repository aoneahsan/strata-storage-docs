---
title: "Переход на Strata Storage"
sidebar_label: "Обзор"
description: "Пошаговые руководства по переходу на Strata Storage с localForage, Dexie.js, @capacitor/preferences и ещё девяти библиотек хранения, с датами проверки."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход на Strata Storage

Каждое руководство ниже сопоставляет вызовы библиотеки с `storage.set()` и соседними методами, показывает, как скопировать уже накопленные данные, и говорит, когда переходить вообще не стоит. Для более узкой задачи некоторые из этих библиотек подходят лучше.

Порядок везде один: установите Strata рядом со старой библиотекой, один раз скопируйте данные, отметив это флагом, прочитайте настоящие ключи обратно, а старую библиотеку удалите в одном из следующих релизов, чтобы при откате данные были на месте.

| Библиотека | Что это | Последняя проверка |
|---|---|---|
| [localForage](./localforage.md) | Асинхронное хранилище «ключ — значение» для браузера: пишет в IndexedDB или WebSQL, при их отсутствии — в localStorage, а API похож на localStorage. | 24 декабря 2026 |
| [idb-keyval](./idb-keyval.md) | Очень маленькое хранилище «ключ — значение» на промисах поверх IndexedDB: get, set, del и несколько пакетных функций. | 24 декабря 2026 |
| [Dexie.js](./dexie.md) | Библиотека-обёртка над IndexedDB со схемой, запросами и массовыми операциями; отдельно есть платная служба синхронизации Dexie Cloud. | 24 декабря 2026 |
| [store2](./store2.md) | Небольшая обёртка над localStorage и sessionStorage: добавляет работу с JSON, пространства имён и область, живущую до закрытия страницы. | 24 декабря 2026 |
| [@capacitor/preferences](./capacitor-preferences.md) | Официальный плагин Capacitor для небольшого хранилища строк «ключ — значение»: UserDefaults на iOS, SharedPreferences на Android и localStorage в вебе. | 24 декабря 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | Плагин сообщества Capacitor для строковых секретов в iOS Keychain и в SharedPreferences под защитой Android Keystore. | 24 декабря 2026 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | Плагин Capacitor 9 для защищённого хранения «ключ — значение» в iOS Keychain (с необязательной синхронизацией iCloud Keychain), а на Android — в файле приложения, зашифрованном AES-GCM ключом из Android KeyStore. | 24 декабря 2026 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | Плагин сообщества Capacitor для нативных баз SQLite и Electron, с шифрованием SQLCipher на нативных платформах и веб-слоем через jeep-sqlite. | 24 декабря 2026 |
| [@ionic/storage](./ionic-storage.md) | Хранилище «ключ — значение» от Ionic на основе localForage: IndexedDB и localStorage сразу, SQLite через дополнительный драйвер, шифрование через Ionic Secure Storage. | 24 декабря 2026 |
| [idb](./idb.md) | Небольшая библиотека, которая повторяет API IndexedDB с промисами и мелкими удобствами, для современных браузеров. | 24 декабря 2026 |
| [unstorage](./unstorage.md) | Универсальный слой «ключ — значение» от UnJS с подключаемыми драйверами для памяти, файловой системы, хранилищ браузера, Capacitor Preferences, баз данных и облачных объектных хранилищ. | 24 декабря 2026 |
| [js-cookie](./js-cookie.md) | Небольшой клиентский API на JavaScript для чтения, записи и удаления cookie вместе с их атрибутами. | 24 декабря 2026 |

Факты в каждом руководстве взяты со страниц самой библиотеки и из реестра npm, рядом с каждым указаны источник и дата. На [страницах сравнения](https://stratastorage.aoneahsan.com/compare) основного сайта те же факты стоят бок о бок.
