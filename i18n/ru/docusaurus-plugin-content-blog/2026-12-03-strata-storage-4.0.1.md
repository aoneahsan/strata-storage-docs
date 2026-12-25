---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 обновляет инструменты разработки и демо-приложение Android для Capacitor 9. API хранилища и форматы данных при этом не изменились."
date: 2026-12-03
authors:
  - name: Команда Strata Storage
    title: Участники разработки пакета
---

## Что изменилось в Strata Storage 4.0.1? {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 обновляет инструменты разработки и демо-приложение Android для приложений на Capacitor 9, а API хранилища и форматы данных остаются прежними. Android Gradle Plugin обновлён до 9.5.3, Gradle — до 9.9.3, Google Services — до 4.6.0, AndroidX WebKit — до 1.18.0.

<!-- truncate -->

Сборка библиотеки для Android теперь останавливается на ошибках lint. Релизная сборка демо сжимает ресурсы, поэтому её отчёт lint завершается. Зависимостей во время выполнения по-прежнему ноль. Диапазон peer-зависимости Capacitor 9 не изменился. Если ваше приложение на Capacitor 8, оно может оставаться на 3.x, но новых релизов там не будет.

Обновление приложения на Capacitor 9:

```bash
yarn add strata-storage@4.0.1
```

Запись о релизе — в [полной истории изменений](https://stratastorage-docs.aoneahsan.com/reference/changelog/).

Для настройки Capacitor 9 пройдите [руководство по Capacitor](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/), а затем [проверку на устройстве](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
