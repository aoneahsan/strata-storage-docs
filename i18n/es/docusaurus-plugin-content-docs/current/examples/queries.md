---
title: "Consultar valores guardados"
topics: [examples, query]
description: "Consulta valores decodificados de Strata Storage con operadores y opciones de resultado, y sus límites: no busca por clave, envoltorio ni índices."
---

# Consultar valores guardados

El `query()` de Strata Storage lee valores del adaptador elegido y compara campos del valor decodificado. No consulta claves de almacenamiento, metadatos del envoltorio ni índices de la base de datos.

- [Escritura y lectura en el navegador](#round-trip)
- [Operadores y opciones de resultado](#operators)
- [Límites](#limits)

<a id="round-trip"></a>
## 🔎 Escritura y lectura en el navegador {#round-trip}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('member:1', {
  name: 'Sam', status: 'active', age: 27, tags: ['team'],
}, { storage: 'memory' });
await storage.set('member:2', {
  name: 'Lee', status: 'paused', age: 19, tags: ['trial'],
}, { storage: 'memory' });

const active = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({ status: 'active' }, { storage: 'memory' });
// active contains { key: 'member:1', value: { ... } }
```

El objeto que pasas a `query()` nombra los campos del valor directamente. Usa `status`, no `value.status`; la `key` devuelta está fuera del valor y no es un campo de la condición.

<a id="operators"></a>
## 🧭 Operadores y opciones de resultado {#operators}

```typescript
const adultsInTeam = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({
  age: { $gte: 18 },
  tags: { $in: ['team'] },
}, {
  storage: 'memory',
  sort: { age: -1 },
  skip: 0,
  limit: 10,
});
```

Las comparaciones admitidas incluyen `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$regex`, `$exists` y `$type`. `$and`, `$or` y `$not` combinan condiciones. `$in` coincide con un campo de arreglo cuando alguno de los operandos indicados aparece en él; no revisa las etiquetas del envoltorio de Strata.

`sort`, `skip` y `limit` dan forma al arreglo devuelto después de comparar. `select` proyecta campos del valor. El resultado sigue siendo un arreglo de registros `{ key, value }`.

<a id="limits"></a>
## ⚠️ Límites {#limits}

`query()` recorre las claves del adaptador elegido y decodifica sus valores. Los adaptadores `indexedDB` y `sqlite` no exponen índices de la base de datos mediante `StrataConfig`. Para conjuntos de datos grandes o compartidos, consulta y agrega en tu servidor; esta API del cliente es para datos locales acotados.
