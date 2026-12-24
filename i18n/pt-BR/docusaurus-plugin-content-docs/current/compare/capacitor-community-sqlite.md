---
title: "Migrar de @capacitor-community/sqlite"
sidebar_label: "De @capacitor-community/sqlite"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quando um banco @capacitor-community/sqlite é, na prática, uma tabela de chave e valor: chamadas SQL e equivalentes no Strata Storage, cópia e quando ficar."
---

# Migrar de @capacitor-community/sqlite

A maioria dos apps que usam este plugin deve ficar com ele. Ele oferece SQL, joins, SQLCipher e suporte a Electron, e o adaptador `sqlite` do Strata não oferece nada disso: não dá para escrever SQL sobre ele. Este guia é para o caso em que o seu banco acabou sendo uma única tabela de chave e valor.

## Comandos SQL e seus equivalentes de chave e valor {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`, uma varredura de todos os valores |

## Copiar a tabela {#copy-the-table}

Isto supõe uma tabela chamada `kv`, com colunas de texto `key` e `value` contendo JSON. Adapte o SQL à sua.

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

O Strata grava no próprio banco, `strata_storage` a menos que você configure outro; o arquivo antigo fica intacto até você excluí-lo. Se o banco antigo é criptografado com SQLCipher, abra-o com o modo e a frase secreta correspondentes e decida antes como os valores ficarão protegidos do outro lado: a [criptografia](../guides/features/encryption.md) do Strata não é SQLCipher. Veja no [adaptador sqlite](../api/adapters/capacitor/sqlite.md) o que ele armazena.

Leia uma chave movida em [cada dispositivo](../guides/platforms/device-verification.md) antes de remover o plugin.

## As páginas do plugin, em resumo {#the-plugins-pages-briefly}

Conferimos as páginas do plugin e a entrada no npm em 24 de dez. de 2026. Sobre as capacidades que comparamos, elas afirmam uma coisa: ele depende de jeep-sqlite. Os armazenamentos web, a URL, o Keychain, o armazenamento seguro do Android, as preferências nativas e uma API comum à web e ao nativo não são abordados; por isso a tabela mostra só essa linha. Entenda-os como sem resposta, não como "não". [Confira você mesmo o @capacitor-community/sqlite](https://github.com/capacitor-community/sqlite) ou abra a [página lado a lado](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite).

| Armazenamento ou capacidade | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Sem dependências de execução | Não. Depende de jeep-sqlite ([fonte](https://registry.npmjs.org/@capacitor-community/sqlite/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 9.0.0 | 5.0.0 |
| Tamanho do bundle | 3.776 bytes com gzip, 23.530 minificado, versão 9.0.0, 24 de dez. de 2026. Só o lado JavaScript; o código nativo não entra na conta | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 344.870, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
