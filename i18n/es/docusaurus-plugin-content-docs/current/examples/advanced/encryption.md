---
description: "Ejemplos de cifrado en Strata Storage: activa AES-GCM en la instancia, cifra solo las claves que lo necesitan y gestiona las contraseñas al ejecutar."
---

# Ejemplos avanzados de cifrado

El gestor de cifrado de Strata solo funciona cuando la instancia tiene `encryption.enabled: true`. Poner `encrypt: true` en una instancia sin esa configuración no activa el cifrado. Estos ejemplos usan la API asíncrona y una contraseña que proporciona la aplicación.

## Cifrado básico {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

No pongas una contraseña real en el código fuente ni la guardes junto al texto cifrado.

## Opciones de configuración {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

El paquete genera una sal y un IV nuevos en cada escritura cifrada. `keySize` y una `salt` literal no son opciones de configuración. Conserva la misma contraseña de usuario para las lecturas posteriores; cada registro lleva la sal y el número de iteraciones que hacen falta para descifrarlo.

## Cifrado según la plataforma {#platform-specific-encryption}

El cifrado con Web Crypto funciona a través de la instancia de Strata configurada. Una app de Capacitor puede usar en su lugar el adaptador nativo `secure` después de registrarlo:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

El comportamiento nativo necesita verificación en dispositivos iOS y Android. Esta API no expone un aviso biométrico ni un ajuste de accesibilidad de Keychain por llamada.

## Cifrado selectivo {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

Una instancia configurada cifra de forma predeterminada cada escritura, así que un valor que deba quedar sin cifrar necesita `encrypt: false`.

## Gestión de claves {#key-management}

Hay que proporcionar otra vez la contraseña para leer un valor cifrado. Si la aplicación la pierde, Strata no puede descifrar ese valor. Deja la recuperación de la contraseña en manos del flujo de la cuenta o del usuario; el paquete no ofrece un servicio de custodia.

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## Ejemplos de casos reales {#real-world-examples}

Para un borrador privado, elige un almacén con espacio suficiente y un vencimiento útil:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

No guardes un número de tarjeta ni un secreto de autenticación del servidor solo porque exista una opción de cifrado local. Deja esos flujos en el servicio al que pertenecen.

## Buenas prácticas {#best-practices}

- Activa el cifrado en la instancia antes de la primera escritura cifrada.
- Usa la API asíncrona; las lecturas y escrituras síncronas no pueden cifrar ni descifrar.
- Proporciona y protege la contraseña fuera del paquete.
- Verifica una escritura y su lectura en cada plataforma prevista.
- Usa el adaptador nativo `secure` para credenciales del dispositivo solo después de probar su ruta nativa.

## Ver también {#see-also}

- [Guía de cifrado](../../guides/features/encryption.md)
- [API de cifrado](../../api/features/encryption.md)
- [Ejemplos básicos de cifrado](../encryption.md)
