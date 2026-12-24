---
description: "El adaptador SQLite de Strata Storage guarda registros de clave y valor en una base nativa en iOS y Android. No expone SQL directo; aquí, preparación y límites."
---

# Adaptador SQLite

El adaptador opcional SQLite de Capacitor guarda los registros de clave y valor de Strata en una base de datos SQLite nativa en iOS y Android. La API pública de Strata sigue siendo de clave y valor: no expone SQL directo, índices ni transacciones SQL atómicas a través de `storage`.

## Registrar y verificar {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

Esto necesita una app de Capacitor en marcha en iOS o Android y un proyecto nativo sincronizado. No puede demostrar una lectura nativa desde una pestaña del navegador. Repite la lectura después de reiniciar la app y sigue la [guía de verificación en dispositivos](../../../guides/platforms/device-verification.md).

## Almacenes nativos separados {#separate-native-stores}

`SqliteAdapter` acepta las opciones de constructor `database` y `table`. Usa instancias distintas cuando cada área necesite su propio almacén físico:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

Los identificadores de la base de datos y de la tabla se validan. No pases datos arbitrarios del usuario como ninguno de los dos nombres. Los cambios de la implementación nativa en varios almacenes y en el envoltorio de valores todavía requieren la matriz de dispositivos del proyecto antes de afirmar que sirven para producción.

## Consultar valores decodificados {#query-decoded-values}

`storage.query()` revisa los campos del valor que devuelve `get()`. No consulta la clave física, los metadatos del envoltorio de Strata ni una ruta `value.*`:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

Para buscar claves por nombre, usa `storage.keys(/^user:/, { storage: 'sqlite' })`. Para un registro pendiente, guarda `syncStatus` dentro del valor y consulta `{ syncStatus: 'pending' }`. Consultar con Strata lee y evalúa los registros decodificados; no es una consulta SQL nativa con índices. Si tu app necesita consultas SQL con índices, usa directamente una API nativa de base de datos.

## Tamaño y vencimiento {#size-and-expiry}

`SqliteAdapter.size(true)` devuelve un desglose en bytes de claves, valores y metadatos en la implementación nativa. Las cifras dependen de los registros reales y de la plataforma. Con el TTL de Strata, un valor vencido se lee como ausente, y `cleanupExpired()` puede recuperar su espacio. Verifica estos comportamientos en el dispositivo de destino antes de depender de ellos.

## Límite de las transacciones {#transaction-boundary}

Internamente, el adaptador ofrece un lote secuencial sin garantías de atomicidad; `capabilities.transactional` es false. Si falla una operación posterior, no se revierte una escritura anterior ya confirmada. Crea una ruta de recuperación en la aplicación cuando varias escrituras deban completarse juntas.

Las rutas de backend nativo, aislamiento, vencimiento y tamaño se siguen en la [verificación en dispositivos](../../../guides/platforms/device-verification.md). Esta página no afirma ningún resultado en simulador ni en dispositivo físico.
