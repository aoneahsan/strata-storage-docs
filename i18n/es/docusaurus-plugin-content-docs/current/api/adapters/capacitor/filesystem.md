---
description: "El adaptador filesystem de Strata Storage guarda los valores como archivos nativos en iOS y Android con Capacitor: preparación, capacidades y métodos."
---

# Adaptador Filesystem

Almacenamiento nativo en el sistema de archivos de iOS y Android mediante Capacitor.

> **v2.6.0:** `FilesystemAdapter` ya tiene una implementación nativa real en iOS y Android. `isAvailable()` devuelve `true` en ambas plataformas. Las versiones anteriores no tenían implementación nativa y, en la práctica, el adaptador no estaba disponible en el dispositivo.
>
> **Pendiente de verificación en dispositivos:** El código nativo está completo y revisado. La aprobación en simulador y en dispositivo real se sigue en [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md).

## Resumen {#overview}

Cada clave se guarda como un solo archivo JSON en un subdirectorio propio dentro del área de almacenamiento aislada de la app:

- **iOS:** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

El contenido del archivo es el envoltorio `StorageValue` completo serializado en JSON, así que el TTL, las etiquetas y los metadatos se conservan al escribir y volver a leer. Las escrituras pasan por un paso intermedio atómico: el valor se escribe en un archivo temporal dentro del subdirectorio reservado `strata_storage/.strata-staging/` y luego se renombra a su lugar. Está pensado para no reemplazar un valor guardado por una escritura parcial; el caso de un cierre inesperado todavía necesita la verificación en dispositivos enlazada arriba.

En la plataforma web (sin Capacitor), `isAvailable()` devuelve `false` y todas las llamadas van a la alternativa de respaldo en memoria.

### Capacidades {#capabilities}

| Función | Compatibilidad |
|---------|---------|
| Persistencia | ✅ Sí (sistema de archivos aislado de la app) |
| Síncrono | ❌ No (E/S asíncrona) |
| Observable | ✅ Sí |
| Permite búsquedas | ✅ Limitadas (recorrido por prefijo de clave) |
| Iterable (`keys()`) | ✅ Sí |
| Capacidad | Limitada por el almacenamiento disponible para la app en el dispositivo |
| Rendimiento | Velocidad de E/S de archivos (variable; más lenta que SQLite con muchas claves pequeñas) |
| Compatibilidad con TTL | ✅ Sí (guardado en el envoltorio del valor) |
| Operaciones por lotes | ✅ Sí |
| Transacciones | ❌ No |
| `size(true)` | ✅ Sí (v2.6.0+) |

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## Referencia de la API {#api-reference}

Todos los métodos siguen el contrato estándar de `BaseAdapter`. Abajo se anotan los comportamientos propios de este adaptador.

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

Devuelve `true` cuando se ejecuta dentro de una app de Capacitor en iOS o Android. Devuelve `false` en un navegador.

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

Lee `strata_storage/<sanitised-key>.json` y deserializa el envoltorio `StorageValue<T>` guardado. Devuelve `null` cuando el archivo no existe. Devuelve `null` (trata la entrada como ausente) cuando el contenido del archivo no es JSON válido: los archivos antiguos dañados no lanzan un error.

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

Serializa `value` en JSON y lo escribe con un renombrado atómico:

1. Escribe en `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. Renombra a `strata_storage/<sanitised-key>.json`

Así no aparecen archivos parciales si el proceso se interrumpe.

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

Elimina `strata_storage/<sanitised-key>.json`. No hace nada si el archivo no existe.

### `clear(): Promise<void>` {#clear-promisevoid}

Elimina todos los archivos `.json` de `strata_storage/`. También quita los archivos del subdirectorio de preparación. No elimina el directorio en sí.

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

Recorre `strata_storage/`, revierte la limpieza del nombre de cada archivo `.json` y devuelve las cadenas de clave originales. Los archivos temporales de `.strata-staging/` nunca se incluyen en esta lista: una clave cuyo nombre se parezca a un archivo temporal (por ejemplo, `"backup.tmp"`) se guarda sin problema y `keys()` la devuelve.

Si se indica `pattern`, el arreglo devuelto se filtra por prefijo o glob.

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

Suma el tamaño en bytes de todos los archivos `.json` de `strata_storage/`.

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` es la suma en bytes de todas las cadenas de clave, `detailed.values` es la suma en bytes de los valores serializados y `detailed.metadata` cubre las marcas de tiempo, las etiquetas y los campos de metadatos.

## Configuración {#configuration}

`FilesystemAdapter` no acepta opciones de constructor por ahora. El nombre del subdirectorio de almacenamiento (`strata_storage`) y el directorio de preparación (`strata_storage/.strata-staging`) son fijos.

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## Notas por plataforma {#platform-notes}

### iOS {#ios}

Los archivos se colocan en el `NSDocumentsDirectory` de la app, así que se incluyen de forma predeterminada en las copias de seguridad de iCloud. Si guardas datos grandes o que se pueden reconstruir (cachés, datos derivados), exclúyelos de la copia de seguridad con el valor de recurso `NSURLIsExcludedFromBackupKey` en el directorio; el adaptador no lo hace automáticamente.

### Android {#android}

Los archivos se colocan en `Context.getFilesDir()`, el área de almacenamiento privado interno de la app. No hacen falta permisos del sistema de archivos (ni `READ_EXTERNAL_STORAGE` ni `WRITE_EXTERNAL_STORAGE`).

El adaptador Filesystem guarda los valores como JSON simple, sin cifrado propio. Para datos sensibles usa el [adaptador Secure](./secure.md), que cifra cada entrada con una clave guardada en Android Keystore.

## Casos de uso {#use-cases}

### Guardar documentos grandes {#persisting-large-documents}

El adaptador Filesystem es más práctico para valores demasiado grandes para Preferences (pensado para valores pequeños) o que encajan de forma natural en un solo archivo, como respuestas de API en caché, borradores del usuario o informes exportados.

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### Almacén de documentos sin conexión {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## Limitaciones {#limitations}

- **Sin jerarquía de subdirectorios**: todos los archivos están en un único directorio `strata_storage/`. Las barras en los nombres de clave se cambian por guiones bajos; no hay una estructura de carpetas anidadas por clave.
- **Sin transacciones**: a diferencia de SQLite, las escrituras simultáneas sobre la misma clave pueden competir entre sí. Usa el adaptador desde un solo contexto de ejecución a la vez o agrega tu propio bloqueo.
- **Más lento que SQLite con muchas claves pequeñas**: cada clave necesita su propia operación de E/S de archivo. Para leer y escribir valores pequeños con mucha frecuencia, prefiere el [adaptador SQLite](./sqlite.md).
- **No disponible en el navegador**: `isAvailable()` devuelve `false` fuera de un entorno de Capacitor.

## Ver también {#see-also}

- [Resumen de los adaptadores de almacenamiento](../README.md)
- [Adaptador SQLite](./sqlite.md): mejor opción para muchos pares pequeños de clave y valor
- [Guía de plataforma: iOS](../../../guides/platforms/ios.md)
- [Guía de plataforma: Android](../../../guides/platforms/android.md)
- [Guía de verificación en dispositivos](../../../guides/platforms/device-verification.md)
