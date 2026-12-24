---
description: "Gardez des valeurs sensibles dans le Keychain d’iOS ou avec le chiffrement d’Android Keystore grâce à l’adaptateur secure : mise en place, réglages, limites."
---

# Adaptateur de stockage sécurisé

Stockez des valeurs sensibles avec l’adaptateur sécurisé natif de Strata Storage dans une application Capacitor.

## Mise en place {#setup}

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

Appelez `registerCapacitorAdapters` avant la première opération native. Dans un navigateur, il n’enregistre aucun adaptateur natif.

## Configuration et limites {#configuration-and-limits}

`StrataConfig.adapters.secure` accepte un booléen. Les `StorageOptions` de chaque opération acceptent `storage`, `ttl`, `encrypt` et les autres options courantes de Strata. Elles n’exposent **pas** l’accessibilité du Keychain, d’exigence biométrique ni de demande d’authentification. Ne comptez pas sur cet adaptateur pour une confirmation biométrique.

Traitez les valeurs stockées comme des identifiants : limitez les clés à l’application, donnez un TTL court quand c’est pertinent et supprimez-les à la déconnexion. Le comportement natif et la persistance demandent une vérification sur des appareils iOS et Android ; voir le [guide de vérification sur appareil](../../../guides/platforms/device-verification.md).

## Voir aussi {#see-also}

- [Guide de la plateforme Capacitor](../../../guides/platforms/capacitor.md)
- [Guide du chiffrement](../../../guides/features/encryption.md)
