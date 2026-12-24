---
slug: /ai
sidebar_label: "Для ИИ-агентов"
sidebar_position: 99
title: "Для ИИ-агентов и LLM"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "Карта strata-storage на одной странице для ИИ-агентов: точки входа, все адаптеры и возможности, привязки к фреймворкам, рецепты и самые частые вызовы API."
---

# Для ИИ-агентов и LLM

Эта страница — плотная карта `strata-storage` на один экран для ИИ-агентов, которые пишут код (Claude Code, Cursor, Copilot и других). По ней пакет можно встроить в **любой** проект: сопоставьте его потребности с подходящими адаптерами и возможностями, не читая весь сайт.

> **Пакет:** `strata-storage` · текущая мажорная версия **5.x** · MIT · **без зависимостей во время выполнения**. Установка: `npm i strata-storage` (или `yarn add strata-storage`). Node ≥ 24.13.

> Для машинного чтения: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (указатель) и [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (вся документация одним файлом, чтобы загрузить её за один раз). В пакет npm входит и [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage).

## Что это {#what-it-is}

Единый **асинхронный и синхронный** API «ключ — значение» поверх многих хранилищ: веб (localStorage, IndexedDB, cookie, Cache API, память, URL), нативные мобильные через Capacitor (Preferences, Keychain/Keystore, SQLite, Filesystem) и, при желании, удалённые (Firebase). **Без зависимостей во время выполнения**; фреймворки, нативная часть и Firebase — необязательные peer-зависимости. Шифрование, сжатие, TTL, запросы, синхронизация, целостность и восстановление включаются отдельно и сочетаются на любом хранилище.

## Точки входа (карта импортов) {#entry-points-import-map}

| Импорт | Что даёт |
|--------|----------|
| `strata-storage` | `Strata`, `defineStorage`, все веб-адаптеры, `URLAdapter`, вспомогательные функции. |
| `strata-storage/default` | Готовый экземпляр `storage` и `ensureInitialized`. |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (без провайдера) и `<StrataProvider>`. |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (на RxJS). |

## Адаптеры (выбор через `{ storage: '...' }`) {#adapters-pick-by--storage--}

| `storage` | Платформа | Синхронный API? | Наблюдение за изменениями | Запросы | Когда выбирать |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | везде | ✅ | ✅ | ✅ | тесты, временный кэш |
| `localStorage` | веб | ✅ | ✅ | ✅ | небольшие постоянные данные |
| `sessionStorage` | веб | ✅ | ✅ | ✅ | данные одной сессии |
| `indexedDB` | веб | ❌ | ❌ | ✅ | большие или структурированные данные |
| `cookies` | веб | ✅ | ❌ | ✅ | небольшие данные, которые читает сервер |
| `cache` | веб | ❌ | ❌ | ✅ | файлы для офлайна / большие blob |
| `url` | веб | ✅ | ✅ | ✅ | состояние интерфейса в URL, которым можно поделиться |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | простые нативные настройки |
| `secure` | Capacitor | ❌ | ❌ | ✅ | секреты (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | структурированные данные / несколько хранилищ (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | значения в виде документов |
| `firestore` | Firebase | ❌ | ✅ | ✅ | синхронизация документов между устройствами и пользователями |
| `realtime` | Firebase | ❌ | ✅ | ❌ | общее состояние с малой задержкой |

Адаптеры с синхронным API поддерживают `getSync/setSync/...`; остальные только асинхронные. См. [справочник адаптеров](./api/adapters/README.md).

`defineStorage()` сам регистрирует веб-адаптеры, **кроме `url`**: перед использованием `{ storage: 'url' }` вызовите `storage.registerAdapter(new URLAdapter())` (импорт из `strata-storage`). Нативным адаптерам нужен `registerCapacitorAdapters()`, а `firestore`/`realtime` — `enableFirebaseSync()`.

## Возможности (по выбору, на любом хранилище) {#features-opt-in-compose-on-any-backend}

| Возможность | Как включить |
|---------|-------------|
| Шифрование | Конфигурация `encryption: { enabled, password, algorithm }` или `{ encrypt: true, encryptionPassword }` для операции |
| Сжатие | `{ compress: true }` (алгоритм `'lz'`) |
| TTL / срок действия | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| Запрос | `query(condition)` сопоставляет собственные поля сохранённого значения (операторы в духе MongoDB) |
| Теги | `{ tags: [...] }` группирует значения; отбор через `clear({ tags })` (через `query()` теги НЕДОСТУПНЫ) |
| Синхронизация между вкладками | `sync: { enabled: true, storages: ['localStorage'] }` |
| Синхронизация между устройствами | `enableFirebaseSync(storage, config)` |
| Целостность / восстановление | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| Пространства имён | `namespace` (в конфигурации или операции) изолирует ключи |

Шифрование (2.7.0): `AES-GCM` (по умолчанию, AEAD) или `AES-CBC` (аутентификация по схеме Encrypt-then-MAC); PBKDF2 по умолчанию 600 000 итераций. См. [API шифрования](./api/features/encryption.md).

## Привязки к фреймворкам (без провайдера) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## Рецепты {#recipes}

**Веб-приложение, быстрое постоянное хранилище**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**Защищённое значение на телефоне (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**Синхронизация между устройствами (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**Зашифрованный секрет со сроком действия**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**Запрос сохранённых значений** (условие сопоставляет собственные поля сохранённого значения)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## Пакет и контакты {#package--contact}

- **Документация:** <https://stratastorage-docs.aoneahsan.com> · **Сайт продукта:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- Сделано с ❤️ **командой Strata Storage**, сопровождает [Ahsan Mahmood](https://aoneahsan.com).
- Вопросы, ошибки и помощь с интеграцией: **aoneahsan@gmail.com**.

> Что учесть агентам: шифрованию в браузере нужен **безопасный контекст** (HTTPS/localhost) для `crypto.subtle`; `getSync`/`setSync` выбрасывают ошибку на асинхронных адаптерах и на зашифрованных или сжатых значениях, там используйте асинхронный API.

## Самые частые вызовы API {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`. Полные сигнатуры: [основной API](./api/core/strata.md).

## Смотрите также {#see-also}

- [Установка](./installation.md) · [Быстрый старт](./quick-start.md) · [Конфигурация](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [История изменений](./reference/changelog.md)
