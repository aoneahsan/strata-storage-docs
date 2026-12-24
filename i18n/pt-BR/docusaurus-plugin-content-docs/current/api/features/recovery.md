---
description: "A recuperação opcional do Strata Storage para dados que não podem sumir em silêncio: somas de verificação, gravações duráveis, espelhamento e snapshots."
---

# Recuperação e integridade

## Visão geral {#overview}

O Strata Storage inclui um conjunto de recursos opcionais de recuperação para dados que você não pode perder em silêncio: somas de verificação de integridade, gravações duráveis, espelhamento com reparo na leitura e snapshots verificados. Adicionados na `2.5.0`. **Todos os recursos daqui vêm desligados por padrão**; cada um tem um custo, então ative só o que um conjunto de dados precisa.

## Recursos {#features}

- **Somas de verificação de integridade**: detectam corrupção acidental na leitura, com uma soma FNV-1a rápida.
- **Gravações duráveis**: leem de volta cada gravação e tentam de novo até confirmar.
- **Espelhamento**: copia as gravações para adaptadores de reserva e recupera a partir deles (reparo na leitura) em caso de corrupção ou ausência no principal.
- **Snapshots e backup automático**: geram backups portáteis, conferidos por soma de verificação, e os agendam.

## Somas de verificação de integridade {#integrity-checksums}

Ative com `integrity: true` na instância, ou por chamada com `{ verify: true }`. O Strata calcula uma soma FNV-1a sobre cada valor armazenado e a confere em cada leitura.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

Quando uma leitura não passa na verificação, o Strata reage nesta ordem:

1. Se `mirror` estiver configurado, tenta o reparo na leitura a partir de um espelho (veja abaixo).
2. Senão, se `{ ignoreCorruption: true }` foi passado, retorna `null`.
3. Senão, lança um `IntegrityError` tipado.

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **Para ser franco:** estas somas são **FNV-1a, que não é criptográfico**. Elas detectam com baixo custo a corrupção *acidental*: gravações cortadas, bits trocados, armazenamento parcial. Elas **não** resistem a uma alteração proposital: um invasor capaz de mudar o valor consegue recalcular a soma. Para resistir a alterações, use o [recurso de criptografia](../../guides/features/encryption.md).

### Funções de soma de verificação independentes {#standalone-checksum-helpers}

As funções de soma de verificação são exportadas para uso direto:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

`verifyChecksum` retorna `true` quando nenhuma soma é fornecida, então pode ser chamada sem condição.

## Gravações duráveis {#durable-writes}

Ative com `durableWrites: true` na instância, ou por chamada com `{ durable: true }`. Depois de gravar, o Strata lê o valor de volta, compara as somas e tenta de novo se houver diferença. Se não conseguir confirmar a gravação depois de algumas tentativas, lança um `StorageError`.

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

Isso acrescenta uma leitura por gravação. Use para gravações que não podem se perder, não para caminhos de alta frequência.

## Espelhamento (reparo na leitura) {#mirroring-read-repair}

`mirror: [storageType, ...]` copia cada gravação e cada remoção para os tipos de armazenamento de reserva da lista. Em caso de ausência no principal ou de corrupção detectada pela verificação de integridade, o Strata recupera o valor do primeiro espelho que ainda passa na verificação e repara o principal no lugar.

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

Os adaptadores de espelho devem estar registrados na instância (os adaptadores web padrão cobrem `localStorage` e `indexedDB`). Falhas dos espelhos vão para o log, mas nunca bloqueiam a operação principal.

## Snapshots e backup automático {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` exporta todos os dados (com metadados) para um texto portátil que traz um manifesto de verificação. `restore()` confere essa soma e lança `IntegrityError` se o backup estiver corrompido. `restore()` também aceita uma string bruta de `export()` (sem manifesto).

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

O conteúdo de um snapshot é restaurado com os envelopes completos; por isso TTL, tags, marcas de criptografia e somas de verificação sobrevivem à restauração (ao contrário de `import()`, que coloca os valores em novos envelopes por meio de `set()`).

### Backup automático agendado {#scheduled-auto-backup}

`autoBackup` agenda snapshots periódicos para um adaptador durável:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

O temporizador é cancelado automaticamente quando você chama `storage.close()`.

## Referência da configuração {#configuration-reference}

| Campo da configuração | Opção por chamada | Padrão | Efeito |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | desligado | Calcula e confere uma soma FNV-1a por valor. |
| `durableWrites: boolean` | `durable: boolean` | desligado | Lê de volta e confere cada gravação, com nova tentativa se houver diferença. |
| `mirror: StorageType[]` | — | nenhum | Copia gravações e remoções para as reservas; repara na leitura em caso de corrupção ou ausência. |
| `autoBackup: { interval, storage, key? }` | — | nenhum | `snapshot()` periódico para um adaptador durável. |
| — | `ignoreCorruption: boolean` | desligado | Se a verificação de integridade falhar (depois do reparo pelo espelho), retorna `null` em vez de lançar erro. |

## Custo e escolhas {#cost--trade-offs}

- A integridade acrescenta um pequeno hash por valor na leitura e na gravação.
- As gravações duráveis acrescentam uma leitura extra por gravação.
- O espelhamento multiplica o custo de gravação pelo número de espelhos.
- O backup automático serializa todos os dados a cada intervalo; escolha um intervalo e um adaptador durável que combinem com o volume dos seus dados.

Ative esses recursos por conjunto de dados, não globalmente, a menos que todo o armazenamento seja crítico.

## Veja também {#see-also}

- [API da classe Strata](../core/strata.md): `snapshot()`, `restore()`, configuração da recuperação
- [Classes de erro](../core/errors.md): `IntegrityError`, `StorageError`
- [Criptografia](../../guides/features/encryption.md): para resistir a alterações (as somas de verificação não são criptográficas)
