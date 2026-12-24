---
title: "Compatibilidad con React Native"
topics: [react-native, capacitor]
description: "Por qué los adaptadores nativos de Strata Storage no funcionan en React Native: dependen de plugins y del entorno de Capacitor. Qué puedes usar en su lugar."
---

# Compatibilidad con React Native

Strata Storage no registra adaptadores de almacenamiento para React Native. Los adaptadores nativos que se exportan desde `strata-storage/capacitor` usan plugins de Capacitor y necesitan su entorno de ejecución. Una app de React Native no puede usarlos eligiendo `secure`, `sqlite` o `preferences` en `defaultStorages`.

Para una app web o de Capacitor, usa el [ejemplo de Capacitor](./capacitor-app.md) y la [guía de la plataforma](../guides/platforms/capacitor.md). Para React Native, usa una biblioteca de almacenamiento con adaptadores hechos para ese entorno. Este paquete no afirma tener una integración con React Native ni una opción biométrica.
