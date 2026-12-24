---
title: "Установка Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "Установите Strata Storage 5.0.0 с Node 24.13 или новее, проверьте запись в браузере, а потом при необходимости добавьте фреймворк, Capacitor или Firebase."
---

# Установка

Strata Storage 5.0.0 требует в инструментах сборки Node 24.13 или новее и поставляется в ESM. У основного пакета нет зависимостей во время выполнения. Интеграции с фреймворками, Firebase и Capacitor — необязательные импорты по подпутям со своими peer-зависимостями. Нативный плагин рассчитан на Capacitor 9. Поддерживается линейка 5.x: для 4.x и более старых релизов больше не будет. Если вы переходите с 4.x, сначала прочитайте [руководство по миграции](./migration.md#from-4x-to-50).

## Добавление пакета {#add-the-package}

```bash
yarn add strata-storage
```

В другом менеджере пакетов используйте его обычную команду добавления. Основная точка входа для браузера — `strata-storage`.

## Проверка записи в браузере {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` регистрирует стандартные веб-адаптеры и инициализируется лениво. Проверка с памятью работает на странице браузера и не запрашивает постоянного хранения. Затем пройдите [быстрый старт](./quick-start.md) с адаптером, который будет в вашем приложении.

## Привязка к фреймворку, только если нужна {#add-a-framework-binding-only-when-needed}

Пакет экспортирует `strata-storage/react`, `strata-storage/vue` и `strata-storage/angular`. Установите в приложение соответствующий фреймворк как peer-зависимость и следуйте [примеру интеграции](./examples/README.md). Простому вызову `defineStorage()` ни Provider, ни плагин фреймворка не нужны.

## Адаптеры Capacitor, только в приложении Capacitor {#add-capacitor-adapters-only-in-a-capacitor-app}

Установите необязательную peer-зависимость `@capacitor/core` менеджером пакетов приложения, а после установки пакета синхронизируйте нативный проект. Зарегистрируйте адаптеры, прежде чем выбирать нативное хранилище:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

Этому фрагменту нужно запущенное приложение Capacitor для iOS или Android. Во вкладке браузера функция регистрации завершается, не добавляя нативных адаптеров. Пройдите [проверку на устройстве](./guides/platforms/device-verification.md), в том числе чтение после перезапуска приложения. Адаптер Secure использует хранилище платформы, но опции запроса биометрии у него нет; не добавляйте текст о Face ID только ради этого пакета.

## Необязательная интеграция с Firebase {#optional-firebase-integration}

Устанавливайте peer-зависимость `firebase`, только если приложение использует [интеграцию с Firebase](./guides/platforms/firebase.md). За её настройку и аутентификацию отвечает ваше приложение. Облачного аккаунта и автоматической синхронизации между устройствами в основном пакете нет.

## Пароли шифрования {#encryption-passwords}

Не кладите пароль шифрования в файл `.env` для браузера или в собранную конфигурацию: инструменты сборки могут встроить его в публичный JavaScript. Для зашифрованной записи нужны экземпляр с включённым шифрованием **и** пароль, который передаёт пользователь или другой подходящий источник во время работы. Точные опции и последствия для восстановления описаны в [руководстве по шифрованию](./guides/features/encryption.md). Секрет сервера должен оставаться только на сервере.

## Устранение неполадок {#troubleshooting}

- «No available storage adapters» обычно означает, что в экземпляре, созданном вручную через `new Strata()`, нет зарегистрированных адаптеров. Возьмите `defineStorage()` со стандартным набором для браузера или зарегистрируйте адаптер явно.
- Нативный адаптер нельзя выбрать на обычной странице браузера. Проверьте регистрацию в Capacitor и среду устройства.
- Если зашифрованная запись выбрасывает ошибку из-за отсутствия пароля, передайте пароль через приложение; не отключайте ошибку и не вшивайте постоянный пароль.

Другие ошибки разобраны на странице [«Устранение неполадок»](./reference/troubleshooting.md).
