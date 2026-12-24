---
description: "Guarda valores sensibles en Keychain de iOS o con el cifrado de Android Keystore mediante el adaptador secure de Strata Storage: preparación y límites."
---

# Adaptador Secure

Guarda valores sensibles con el adaptador seguro nativo de Strata Storage en una app de Capacitor.

## Preparación {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

Llama a `registerCapacitorAdapters` antes de la primera operación nativa. En un navegador no registra ningún adaptador nativo.

## Configuración y límites {#configuration-and-limits}

`StrataConfig.adapters.secure` acepta un booleano. Las `StorageOptions` de cada operación admiten `storage`, `ttl`, `encrypt` y otras opciones comunes de Strata. **No** exponen la accesibilidad de Keychain, un requisito biométrico ni un aviso de autenticación. No uses este adaptador para un flujo de confirmación biométrica.

Trata los valores guardados como credenciales: limita las claves a la aplicación, usa un TTL corto donde corresponda y elimínalas al cerrar sesión. El comportamiento nativo y la persistencia necesitan verificación en dispositivos iOS y Android; consulta la [guía de verificación en dispositivos](../../../guides/platforms/device-verification.md).

## Ver también {#see-also}

- [Guía de la plataforma Capacitor](../../../guides/platforms/capacitor.md)
- [Guía de cifrado](../../../guides/features/encryption.md)
