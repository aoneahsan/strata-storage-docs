---
description: "Примеры Strata Storage по задачам: простые вызовы, шифрование, TTL и другие возможности, веб и нативные платформы, привязки к фреймворкам, решения из практики."
---

# Примеры Strata Storage

Здесь собраны практические примеры того, как применять Strata Storage в разных ситуациях.

## Простые примеры {#basic-examples}

- [Основы](./basic-usage.md) — простые операции get и set
- [Конфигурация](./configuration.md) — разные опции
- [Обработка ошибок](./error-handling.md) — что делать при ошибках хранилища

## Примеры возможностей {#feature-examples}

- [Шифрование](./encryption.md) — защищённое хранение данных
- [Сжатие](./compression.md) — примеры сжатия данных
- [TTL и срок действия](./ttl-expiration.md) — данные, которые истекают сами
- [Синхронизация между вкладками](./cross-tab-sync.md) — несколько вкладок сразу
- [Запросы](./queries.md) — расширенный поиск по данным
- [Миграции](./migrations.md) — примеры переноса данных

## Примеры по платформам {#platform-examples}

- [Веб-приложение](./web-app.md) — работа в браузере
- [React Native](./react-native.md) — граница поддержки пакета и альтернативы
- [Приложение Capacitor](./capacitor-app.md) — работа с плагином Capacitor
- [Приложение Ionic](./ionic-app.md) — интеграция с Ionic

## Примеры для фреймворков {#framework-examples}

- [Хуки React](./react-hooks.md) — интеграция с React
- [Композаблы Vue](./vue-composables.md) — интеграция с Vue 3
- [Сервисы Angular](./angular-services.md) — интеграция с Angular

## Сложные примеры {#advanced-examples}

- [Несколько хранилищ](./multi-storage.md) — разные типы хранилищ вместе
- [Оптимизация производительности](./performance.md) — как ускорить работу
- [Работа офлайн](./offline-support.md) — приложения, которые начинают с офлайна
- [Синхронизация данных](./data-sync.md) — обмен с сервером

## Примеры из практики {#real-world-examples}

- [Аутентификация пользователей](./user-auth.md) — сессии на сервере и локальное состояние интерфейса
- [Корзина](./shopping-cart.md) — корзина интернет-магазина
- [Сохранение данных формы](./form-persistence.md) — незаконченная форма не теряется
- [Управление кэшем](./cache-management.md) — кэширование ответов API
- [Аналитика](./analytics.md) — хранение данных аналитики

## Запуск примеров {#running-examples}

На одних страницах фрагменты полные, на других показана часть приложения, и для них нужны ваши данные, сервер или фреймворк. Начните с проверенной записи и обратного чтения в браузере:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

Целое приложение смотрите в репозитории: [демо-приложение](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app).
