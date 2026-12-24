---
title: "Prise en charge de React Native"
topics: [react-native, capacitor]
description: "Pourquoi les adaptateurs natifs de Strata Storage ne marchent pas dans React Native : ils demandent Capacitor. Et ce que l’application peut utiliser."
---

# Prise en charge de React Native

Strata Storage n’enregistre pas d’adaptateurs de stockage pour React Native. Les adaptateurs natifs exportés depuis `strata-storage/capacitor` utilisent des plugins Capacitor et demandent un environnement Capacitor. Une application React Native ne peut pas les utiliser en choisissant `secure`, `sqlite` ou `preferences` dans `defaultStorages`.

Pour une application web ou Capacitor, suivez l’[exemple Capacitor](./capacitor-app.md) et le [guide de la plateforme](../guides/platforms/capacitor.md). Pour React Native, utilisez une bibliothèque de stockage dont les adaptateurs sont faits pour cet environnement. Ce paquet n’annonce ni intégration React Native ni option biométrique.
