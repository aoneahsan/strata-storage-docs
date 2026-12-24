---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 agrega a StorageType los nombres de Firebase: { storage: 'firestore' } y { storage: 'realtime' } pasan la comprobación sin un cast."
---

La versión 3.1.4 corrige los nombres de TypeScript para los adaptadores opcionales de Firebase. Después de registrar el adaptador de Firestore o de Realtime Database, puedes elegir `{ storage: 'firestore' }` o `{ storage: 'realtime' }` sin un cast de tipo.

<!-- truncate -->

Los adaptadores ya funcionaban en ejecución. Esta versión agrega sus nombres a `StorageType` y actualiza las indicaciones de versiones del README; no cambia el comportamiento en ejecución. Registra el adaptador opcional de Firebase antes de elegirlo y prueba la vía que usa tu app.

Actualiza con:

```bash
yarn add strata-storage@3.1.4
```

Lee el [registro de cambios completo](/reference/changelog) para ver el detalle exacto de la versión.

La [guía de Firebase](/guides/platforms/firebase) muestra cómo registrar los adaptadores de Firestore y Realtime Database antes de elegirlos.
