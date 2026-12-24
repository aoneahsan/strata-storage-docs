---
description: "Guarda ajustes pequeños de la app en las preferencias nativas con Strata Storage: UserDefaults en iOS y SharedPreferences en Android. Preparación y pruebas."
---

# Adaptador Preferences

Guarda ajustes pequeños de la app en las preferencias nativas de iOS y Android mediante Capacitor.

## Preparación {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

Llama a `registerCapacitorAdapters` en una app nativa de Capacitor antes de la primera operación de almacenamiento nativo. En un navegador, la función de registro termina sin registrar adaptadores nativos.

## Configuración {#configuration}

`StrataConfig.adapters.preferences` acepta un booleano. No expone opciones de App Group, prefijo de clave ni sincronización con iCloud. Usa el `namespace` de la instancia para separar grupos lógicos de claves.

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

Para registros más grandes usa el [adaptador SQLite](./sqlite.md) o el [adaptador Filesystem](./filesystem.md). Usa el [adaptador Secure](./secure.md) para los valores sensibles.

## Verificación {#verification}

La lectura, la escritura, la persistencia y la disponibilidad nativas todavía requieren pruebas en dispositivos iOS y Android. Consulta la [guía de verificación en dispositivos](../../../guides/platforms/device-verification.md).
