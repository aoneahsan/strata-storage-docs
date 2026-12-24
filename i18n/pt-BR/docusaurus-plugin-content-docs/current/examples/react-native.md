---
title: "Suporte a React Native"
topics: [react-native, capacitor]
description: "Por que os adaptadores nativos do Strata Storage não rodam no React Native: eles dependem de plugins e do ambiente do Capacitor. E o que usar no lugar."
---

# Suporte a React Native

O Strata Storage não registra adaptadores de armazenamento para React Native. Os adaptadores nativos exportados de `strata-storage/capacitor` usam plugins Capacitor e exigem o ambiente de execução do Capacitor. Um app React Native não consegue usá-los escolhendo `secure`, `sqlite` ou `preferences` em `defaultStorages`.

Para um app web ou Capacitor, use o [exemplo com Capacitor](./capacitor-app.md) e o [guia da plataforma](../guides/platforms/capacitor.md). Para React Native, use uma biblioteca de armazenamento com adaptadores feitos para esse ambiente. Este pacote não afirma ter nenhuma integração com React Native nem opção biométrica.
