---
description: "Cifra valores de Strata Storage con Web Crypto: activa el cifrado en la instancia, da la contraseña por llamada o por instancia y cifra solo lo necesario."
---

# Ejemplos de cifrado

Strata usa Web Crypto para los valores cifrados. Crea una instancia con el cifrado activado y luego proporciona una contraseña en la operación o en la instancia. Una instancia `defineStorage()` simple no inicializa el gestor de cifrado, aunque después un `set()` pase `encrypt: true`.

## Cifrado básico {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

La contraseña debe volver a estar disponible para descifrar el valor. No la escribas en el código ni la guardes junto a los datos cifrados.

## Cifrado global {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

La contraseña configurada se aplica a las operaciones cifradas de esa instancia. Protégela en la aplicación.

## Cifrado selectivo {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

Cuando el cifrado está activado de forma global, marca con `encrypt: false` cada escritura que deba quedar sin cifrar.

## Gestión de contraseñas {#password-management}

Usa un paso de desbloqueo propio de la aplicación. No tomes la ausencia de un valor de verificación como un desbloqueo correcto. Por ejemplo, crea un marcador cuando el usuario defina una contraseña por primera vez y exige ese marcador en los desbloqueos siguientes:

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

Esto comprueba si la contraseña proporcionada descifra el marcador. Es un ejemplo local, no un sistema de autenticación de cuentas.

## Derivación de claves {#key-derivation}

Strata deriva una clave de cifrado de la contraseña proporcionada con PBKDF2. La configuración `encryption` acepta `iterations`, `saltLength`, `keyLength` y `algorithm`. Genera una sal nueva en cada escritura cifrada, así que la aplicación no necesita calcular el hash de la contraseña.

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## Almacenamiento de archivos cifrados {#encrypted-file-storage}

Un `File` no se guarda como un objeto vivo del navegador. Convierte sus bytes en un valor serializable antes de escribirlo y ajusta su tamaño a la cuota del adaptador elegido:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## Datos de formulario protegidos {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

Conserva la contraseña disponible para una lectura posterior y quita el borrador cuando el usuario lo descarte.

## Ver también {#see-also}

- [Guía de cifrado](../guides/features/encryption.md)
- [API de cifrado](../api/features/encryption.md)
