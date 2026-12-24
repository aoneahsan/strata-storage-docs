---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "O Strata Storage 3.1.4 inclui os nomes Firebase opcionais em StorageType: { storage: 'firestore' } e { storage: 'realtime' } passam nos tipos sem conversão."
---

A versão 3.1.4 corrige os nomes TypeScript dos adaptadores Firebase opcionais. Depois de registrar o adaptador Firestore ou Realtime Database, você pode escolher `{ storage: 'firestore' }` ou `{ storage: 'realtime' }` sem conversão de tipo.

<!-- truncate -->

Os adaptadores já funcionavam na execução. Esta versão acrescenta os nomes deles a `StorageType` e atualiza as orientações de versão no README; não muda o comportamento em execução. Registre o adaptador Firebase opcional antes de escolhê-lo e teste o caminho que o seu app usa.

Atualize com:

```bash
yarn add strata-storage@3.1.4
```

Leia o [registro de alterações completo](/reference/changelog) para ver os detalhes da versão.

O [guia do Firebase](/guides/platforms/firebase) mostra como registrar os adaptadores Firestore e Realtime Database antes de escolhê-los.
