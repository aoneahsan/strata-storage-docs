---
title: "Migrar desde @capacitor-community/sqlite"
sidebar_label: "Desde @capacitor-community/sqlite"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Cuando una base de @capacitor-community/sqlite es en realidad una tabla de clave y valor: equivalentes en Strata Storage, copia de la tabla y cuándo no moverte."
---

# Pasar desde @capacitor-community/sqlite

La mayoría de las apps que usan este plugin deberían conservarlo. Te da SQL, joins, SQLCipher y compatibilidad con Electron, y el adaptador `sqlite` de Strata no te da nada de eso: no puedes escribir SQL con él. Esta guía es para cuando tu base de datos resultó ser una sola tabla de clave y valor.

## Sentencias SQL y sus equivalentes de clave y valor {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`, un recorrido de todos los valores |

## Copiar la tabla {#copy-the-table}

Se supone una tabla llamada `kv` con columnas de texto `key` y `value` que contienen JSON. Cambia el SQL para que coincida con la tuya.

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata escribe en su propia base de datos, `strata_storage` salvo que configures otra, así que el archivo anterior queda intacto hasta que lo elimines. Si la base anterior está cifrada con SQLCipher, ábrela con el modo y la frase de contraseña que correspondan, y decide primero cómo se protegen los valores del otro lado: el [cifrado](../guides/features/encryption.md) de Strata no es SQLCipher. Consulta el [adaptador sqlite](../api/adapters/capacitor/sqlite.md) para ver qué guarda.

Lee una clave movida en [cada dispositivo](../guides/platforms/device-verification.md) antes de quitar el plugin.

## Las páginas del plugin, en breve {#the-plugins-pages-briefly}

Revisamos las páginas del plugin y su ficha de npm el 24 dic 2026. De las capacidades que comparamos, indican una sola cosa: depende de jeep-sqlite. No hablan de los almacenes web, la URL, Keychain, el almacenamiento seguro de Android, las preferencias nativas ni una API común para web y nativo, así que la tabla muestra solo esa fila. Tómalos como sin respuesta, no como un "no". [Comprueba @capacitor-community/sqlite por tu cuenta](https://github.com/capacitor-community/sqlite) o abre la [página comparativa](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite).

| Almacén o capacidad | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Sin dependencias de ejecución | No. Depende de jeep-sqlite ([fuente](https://registry.npmjs.org/@capacitor-community/sqlite/latest), 24 dic 2026) | Sí |

| Dato del paquete | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Licencia | MIT ([fuente](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([fuente](https://registry.npmjs.org/strata-storage/latest)) |
| Versión en npm | 9.0.0 | 5.0.1 |
| Tamaño del bundle | 3,776 bytes con gzip, 23,530 minificado, versión 9.0.0, 24 dic 2026. Solo la parte de JavaScript; el código nativo no se cuenta | 23,285 bytes con gzip, 83,954 minificado, versión 5.0.1, 25 dic 2026 |
| Descargas semanales | 344,870, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220, del 16 dic 2026 al 22 dic 2026 ([fuente](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Medimos ambos tamaños el 24 dic 2026: esbuild 0.28.2, la entrada principal completa, minificada, sin las dependencias peer y luego con gzip.
