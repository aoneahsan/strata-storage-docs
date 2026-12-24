---
description: "O adaptador SQLite do Strata Storage guarda registros de chave e valor em um banco nativo no iOS e no Android, sem expor SQL: configuração e limites."
---

# Adaptador SQLite

O adaptador SQLite opcional do Capacitor armazena os registros de chave e valor do Strata em um banco SQLite nativo no iOS e no Android. A API pública do Strata continua sendo de chave e valor: ela não expõe SQL direto, índices nem transações SQL atômicas por `storage`.

## Registrar e verificar {#register-and-verify}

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

Isto precisa de um app Capacitor iOS ou Android em execução e de um projeto nativo sincronizado. Uma aba do navegador não consegue provar uma leitura nativa. Repita a leitura depois de reiniciar o app e siga o [guia de verificação em dispositivo](../../../guides/platforms/device-verification.md).

## Armazenamentos nativos separados {#separate-native-stores}

`SqliteAdapter` aceita as opções de construtor `database` e `table`. Use instâncias distintas quando áreas diferentes precisarem de armazenamentos físicos diferentes:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

Os identificadores de banco e de tabela são validados. Não passe texto livre do usuário como nome de nenhum dos dois. As mudanças nativas de vários armazenamentos e do envelope de valor ainda precisam da bateria de testes em dispositivo do projeto antes de qualquer afirmação para produção.

## Consultar valores decodificados {#query-decoded-values}

`storage.query()` compara campos do valor retornado por `get()`. Ela não consulta a chave física, os metadados do envelope do Strata nem um caminho `value.*`:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

Para achar chaves pelo nome, use `storage.keys(/^user:/, { storage: 'sqlite' })`. Para um registro pendente, guarde `syncStatus` dentro do valor e consulte `{ syncStatus: 'pending' }`. Uma consulta pelo Strata lê e avalia os registros decodificados; não é uma consulta SQL nativa com índice. Se o seu app precisa de consultas SQL com índice, use direto uma API de banco de dados nativa.

## Tamanho e expiração {#size-and-expiry}

`SqliteAdapter.size(true)` retorna o detalhamento em bytes de chaves, valores e metadados na implementação nativa. Os números dependem dos registros reais e da plataforma. O TTL do Strata faz valores expirados serem lidos como ausentes, e `cleanupExpired()` pode recuperar o espaço. Verifique esses comportamentos no dispositivo de destino antes de contar com eles.

## Limite das transações {#transaction-boundary}

Internamente, o adaptador oferece um lote sequencial, no melhor esforço; `capabilities.transactional` é false. Uma operação posterior que falha não desfaz uma gravação anterior já confirmada. Crie um caminho de recuperação no app quando várias gravações precisarem dar certo juntas.

A implementação nativa, o isolamento, a expiração e o tamanho são acompanhados na [verificação em dispositivo](../../../guides/platforms/device-verification.md). Esta página não afirma nenhum resultado em simulador ou em dispositivo físico.
