---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 исправляет сборку для Android: приложения на текущем Android Gradle Plugin снова могут сконфигурировать strata-storage (ISSUE-12)."
---

Android: приложения на текущем AGP снова конфигурируют strata-storage (ISSUE-12).

<!-- truncate -->

## Исправлено {#fixed}

- **Android: приложения на текущем AGP не могли сконфигурировать `:strata-storage`** (ISSUE-12). В `android/build.gradle` была ссылка на `getDefaultProguardFile('proguard-android.txt')`, а текущие версии Android Gradle Plugin отклоняют её при конфигурации, потому что файл содержит `-dontoptimize`. Из-за этого падала вся сборка приложения, хотя библиотека задаёт `minifyEnabled false`. Теперь используется `proguard-android-optimize.txt`, как во всех официальных плагинах Capacitor. JavaScript и API не менялись.

Вся история — в [истории изменений](/reference/changelog). Установка: `yarn add strata-storage@3.0.1`.

Подключаете нативные адаптеры на Android? В [руководстве по Android](/guides/platforms/android) описаны плагин Capacitor и хранилище каждого адаптера.
