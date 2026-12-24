---
description: "Recuperación opcional en Strata Storage para datos que no debes perder en silencio: sumas de verificación, escrituras duraderas, espejos e instantáneas."
---

# Recuperación e integridad

## Resumen {#overview}

Strata Storage incluye un conjunto de funciones de recuperación opcionales para datos que no te puedes permitir perder en silencio: sumas de verificación de integridad, escrituras duraderas, espejos con reparación al leer e instantáneas con integridad verificada. Se agregaron en `2.5.0`. **Todas están apagadas de forma predeterminada**: cada una tiene un costo, así que activa solo lo que necesite cada conjunto de datos.

## Funciones {#features}

- **Sumas de verificación de integridad**: detectan al leer un daño accidental con una suma FNV-1a rápida.
- **Escrituras duraderas**: vuelven a leer cada escritura y reintentan hasta confirmarla.
- **Espejos**: copian las escrituras a adaptadores de respaldo y recuperan el valor desde ellos (reparación al leer) si hay daños o falta en el principal.
- **Instantáneas y copia automática**: producen copias portátiles con suma de verificación y las programan.

## Sumas de verificación de integridad {#integrity-checksums}

Se activan con `integrity: true` en la instancia, o por llamada con `{ verify: true }`. Strata calcula una suma FNV-1a de cada valor guardado y la verifica en cada lectura.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

Cuando una lectura no pasa la verificación, Strata responde en este orden:

1. Si `mirror` está configurado, intenta reparar al leer desde un espejo (ver más abajo).
2. Si no, y se pasó `{ ignoreCorruption: true }`, devuelve `null`.
3. Si no, lanza un `IntegrityError` con tipo.

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **Con franqueza:** estas sumas son **FNV-1a, que no es criptográfico**. Detectan a bajo costo el daño *accidental*: escrituras cortadas, bits cambiados, almacenamiento parcial. **No** resisten una manipulación deliberada: quien pueda modificar el valor puede recalcular la suma. Para resistir manipulaciones, usa el [cifrado](../../guides/features/encryption.md).

### Funciones de suma de verificación {#standalone-checksum-helpers}

Las funciones de suma de verificación se exportan para usarlas directamente:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

`verifyChecksum` devuelve `true` cuando no recibe una suma, así que se puede llamar siempre sin riesgo.

## Escrituras duraderas {#durable-writes}

Se activan con `durableWrites: true` en la instancia, o por llamada con `{ durable: true }`. Después de escribir, Strata vuelve a leer el valor y compara las sumas, y reintenta si no coinciden. Si no puede confirmar la escritura tras unos pocos intentos, lanza un `StorageError`.

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

Esto agrega una lectura por escritura. Úsalo en escrituras que no se deben perder, no en rutas de mucha frecuencia.

## Espejos (reparación al leer) {#mirroring-read-repair}

`mirror: [storageType, ...]` copia cada escritura y cada eliminación en los tipos de almacenamiento de respaldo indicados. Cuando falta el valor en el principal o la comprobación de integridad detecta un daño, Strata recupera el valor del primer espejo que todavía pasa la verificación y repara el principal en su lugar.

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

Los adaptadores espejo deben estar registrados en la instancia (los adaptadores web predeterminados cubren `localStorage` e `indexedDB`). Los fallos de un espejo se registran, pero nunca bloquean la operación principal.

## Instantáneas y copia automática {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` exporta todos los datos (metadatos incluidos) a una cadena portátil que lleva un manifiesto con la suma de verificación. `restore()` valida esa suma y lanza `IntegrityError` si la copia está dañada. `restore()` también acepta una cadena simple de `export()` (sin manifiesto).

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

Las instantáneas se restauran con los envoltorios completos de los valores, así que el TTL, las etiquetas, los indicadores de cifrado y las sumas de verificación sobreviven a la restauración (a diferencia de `import()`, que vuelve a envolver los valores con `set()`).

### Copia automática programada {#scheduled-auto-backup}

`autoBackup` programa instantáneas periódicas en un adaptador duradero:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

El temporizador se borra automáticamente cuando llamas a `storage.close()`.

## Referencia de configuración {#configuration-reference}

| Campo de configuración | Opción por llamada | Predeterminado | Efecto |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | apagado | Calcula y verifica una suma FNV-1a por valor. |
| `durableWrites: boolean` | `durable: boolean` | apagado | Vuelve a leer y verifica cada escritura; reintenta si no coincide. |
| `mirror: StorageType[]` | — | ninguno | Copia escrituras y eliminaciones a los respaldos; repara al leer si hay daños o falta el valor. |
| `autoBackup: { interval, storage, key? }` | — | ninguno | `snapshot()` periódico en un adaptador duradero. |
| — | `ignoreCorruption: boolean` | apagado | Si falla la comprobación de integridad (tras intentar los espejos), devuelve `null` en lugar de lanzar un error. |

## Costo de cada función {#cost--trade-offs}

- La integridad agrega un hash pequeño por valor al leer y al escribir.
- Las escrituras duraderas agregan una lectura más por escritura.
- Los espejos multiplican el costo de escritura por el número de espejos.
- La copia automática serializa todos los datos en cada intervalo: elige un intervalo y un adaptador duradero acordes con el tamaño de tus datos.

Actívalas por conjunto de datos, no para todo, a menos que todo el almacén sea crítico.

## Ver también {#see-also}

- [API de la clase Strata](../core/strata.md): `snapshot()`, `restore()` y la configuración de recuperación
- [Clases de error](../core/errors.md): `IntegrityError`, `StorageError`
- [Cifrado](../../guides/features/encryption.md): para resistir manipulaciones (las sumas de verificación no son criptográficas)
