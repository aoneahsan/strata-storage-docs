---
title: "Guia da plataforma iOS"
topics: [ios, capacitor]
description: "Strata Storage no iOS: instale e configure o plugin Capacitor, escolha entre UserDefaults, Keychain, SQLite e arquivos e confira a leitura em um dispositivo."
---

# Guia da plataforma iOS

O plugin Capacitor do Strata Storage fornece os adaptadores `preferences` (UserDefaults), `secure` (Keychain), `sqlite` e `filesystem` no iOS.

O Strata Storage 5.x é feito para o Capacitor 9 e o iOS 16 ou mais recente.

## Instalação {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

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
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

A função auxiliar só registra os adaptadores nativos dentro de um app Capacitor. Use a instância `storage` preparada em todo o app.

## Opções de armazenamento {#storage-choices}

| Adaptador | Use para | Limite |
|---|---|---|
| `preferences` | Pequenos ajustes do app | Sem criptografia; sem opção de sincronização do iCloud em `StrataConfig` |
| `secure` | Dados sensíveis de chave e valor | Sem opção de pedido biométrico nem de acessibilidade do Keychain em `StorageOptions` |
| `sqlite` | Conjuntos maiores e estruturados de chave e valor | `Strata`, no nível superior, não tem uma API atômica `transaction()` |
| `filesystem` | Valores JSON em arquivo | O diretório é fixado pelo adaptador nativo |

As definições do plugin Capacitor incluem métodos de nível mais baixo do Keychain e do UserDefaults, mas as opções do adaptador `Strata` não expõem App Groups, uma exigência biométrica, a sincronização do iCloud nem um diretório por chamada. Use uma integração nativa verificada à parte se o seu app precisa de um desses comportamentos.

## Verificação {#verification}

Rode a [matriz de testes em dispositivo](./device-verification.md) em um simulador ou dispositivo. Confira os valores depois de forçar o encerramento do app e abri-lo de novo e confirme o local de armazenamento nativo de cada adaptador. Um teste no navegador não prova a persistência do Keychain, do UserDefaults, do SQLite nem do sistema de arquivos.

## Veja também {#see-also}

- [Guia do Capacitor](./capacitor.md)
- [Adaptador SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptador Secure](../../api/adapters/capacitor/secure.md)
