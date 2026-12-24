---
title: "Guia da plataforma Android"
topics: [android, capacitor]
description: "Strata Storage no Android: instale e configure o plugin Capacitor, escolha entre preferences, secure, sqlite e filesystem e confira a leitura no dispositivo."
---

# Guia da plataforma Android

O plugin Capacitor do Strata Storage fornece os adaptadores `preferences` (SharedPreferences), `secure` (preferências criptografadas), `sqlite` e `filesystem` no Android.

## Instalação {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

O Strata Storage 5.x é feito para o Capacitor 9. A biblioteca Android compila com a API 37 e exige a API 26 ou mais recente. O adaptador `secure` criptografa em AES-256-GCM com chaves mantidas no Android Keystore; os valores gravados pela 4.x passam para o novo arquivo na primeira vez que cada um é lido. A biblioteca fornece regras R8 para o app que a usa. O app escolhe o target SDK; examine a configuração mesclada antes de publicar.

## Configuração nativa {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('token', token, { storage: 'secure' });
```

Os adaptadores nativos exigem um app Capacitor Android em execução. O adaptador Filesystem usa o diretório interno do app; por isso esta API não exige permissões amplas de armazenamento externo. Não adicione `MANAGE_EXTERNAL_STORAGE` nem as antigas permissões de leitura e gravação para estas operações.

## Opções de armazenamento {#storage-choices}

| Adaptador | Use para | Limite |
|---|---|---|
| `preferences` | Pequenos ajustes do app | Sem criptografia |
| `secure` | Dados sensíveis de chave e valor | Sem opção de pedido biométrico em `StorageOptions` |
| `sqlite` | Conjuntos maiores e estruturados de chave e valor | `Strata`, no nível superior, não tem uma API atômica `transaction()` |
| `filesystem` | Um valor JSON por chave, em arquivo | Sem opção de diretório por chamada |

Os campos de configuração `adapters.preferences` e `adapters.secure` são booleanos. Opções por chamada como `directory`, `allowBackup`, `keyAlias` e `userAuthenticationRequired` não estão na API pública TypeScript. Trate a política de backup do Android na configuração nativa do app, não em uma opção de `set()` do Strata.

## Verificação {#verification}

Rode a [matriz de testes em dispositivo](./device-verification.md) depois de sincronizar o pacote. Confira leitura e gravação, persistência depois de forçar a parada, isolamento do SQLite e operações com arquivos em um dispositivo ou emulador. A ponte nativa não é exercitada por um navegador web.

## Veja também {#see-also}

- [Guia do Capacitor](./capacitor.md)
- [Adaptador SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptador Secure](../../api/adapters/capacitor/secure.md)
