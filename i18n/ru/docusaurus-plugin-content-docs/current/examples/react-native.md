---
title: "Поддержка React Native"
topics: [react-native, capacitor]
description: "Почему нативные адаптеры Strata Storage не работают в React Native: им нужны плагины и среда Capacitor. Что может сделать вместо этого приложение React Native."
---

# Поддержка React Native

Адаптеров хранилища для React Native в Strata Storage нет. Нативные адаптеры из `strata-storage/capacitor` используют плагины Capacitor и требуют его среды выполнения. Приложение React Native не получит их, указав `secure`, `sqlite` или `preferences` в `defaultStorages`.

Для веба и Capacitor есть [пример для Capacitor](./capacitor-app.md) и [руководство по платформе](../guides/platforms/capacitor.md). Для React Native возьмите библиотеку хранения с адаптерами для этой среды. Ни интеграции с React Native, ни опции биометрии этот пакет не заявляет.
