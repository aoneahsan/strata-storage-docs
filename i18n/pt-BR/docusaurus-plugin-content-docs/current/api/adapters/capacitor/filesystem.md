---
description: "O adaptador Filesystem do Strata Storage guarda valores em arquivos nativos no iOS e no Android pelo Capacitor: configuração, capacidades e métodos."
---

# Adaptador Filesystem

Armazenamento no sistema de arquivos nativo do iOS e do Android, pelo Capacitor.

> **v2.6.0:** `FilesystemAdapter` agora tem uma implementação nativa de verdade no iOS e no Android. `isAvailable()` retorna `true` nas duas plataformas. As versões anteriores não tinham implementação nativa, e o adaptador na prática não funcionava no dispositivo.
>
> **Verificação em dispositivo pendente:** o código nativo está completo e revisado. A aprovação em simulador e em dispositivo real é acompanhada em [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md).

## Visão geral {#overview}

Cada chave é guardada como um único arquivo JSON, em uma subpasta própria dentro da área isolada do app:

- **iOS:** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

O conteúdo do arquivo é o envelope `StorageValue` completo, serializado em JSON; por isso o TTL, as tags e os metadados sobrevivem a um ciclo de gravação e leitura. As gravações passam por uma etapa atômica: o valor é gravado em um arquivo temporário na subpasta reservada `strata_storage/.strata-staging/` e depois renomeado para o lugar final. Isso foi feito para evitar que uma gravação parcial substitua um valor armazenado; o caminho de queda do app ainda precisa da verificação em dispositivo indicada acima.

Na plataforma web (fora do Capacitor), `isAvailable()` retorna `false` e todas as chamadas vão para a alternativa em memória.

### Capacidades {#capabilities}

| Recurso | Suporte |
|---------|---------|
| Persistência | ✅ Sim (sistema de arquivos isolado do app) |
| Síncrono | ❌ Não (E/S assíncrona) |
| Observável | ✅ Sim |
| Pesquisável | ✅ Limitado (varredura por prefixo de chave) |
| Iterável (`keys()`) | ✅ Sim |
| Capacidade | Limitada pelo espaço disponível para o app no dispositivo |
| Desempenho | Velocidade de E/S de arquivos (variável; mais lento que SQLite para muitas chaves pequenas) |
| Suporte a TTL | ✅ Sim (guardado no envelope do valor) |
| Suporte a lotes | ✅ Sim |
| Suporte a transações | ❌ Não |
| `size(true)` | ✅ Sim (v2.6.0+) |

## Uso {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## Referência da API {#api-reference}

Todos os métodos seguem o contrato padrão de `BaseAdapter`. Os comportamentos próprios deste adaptador estão descritos abaixo.

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

Retorna `true` dentro de um app Capacitor no iOS ou no Android. Retorna `false` no navegador.

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

Lê `strata_storage/<sanitised-key>.json` e desserializa o envelope `StorageValue<T>` armazenado. Retorna `null` quando o arquivo não existe. Retorna `null` (trata a entrada como ausente) quando o conteúdo do arquivo não é um JSON válido; arquivos antigos corrompidos não lançam erro.

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

Serializa `value` em JSON e grava com uma renomeação atômica:

1. Grava em `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. Renomeia para `strata_storage/<sanitised-key>.json`

Assim, nenhum arquivo parcial aparece se o processo for interrompido.

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

Exclui `strata_storage/<sanitised-key>.json`. Não faz nada se o arquivo não existir.

### `clear(): Promise<void>` {#clear-promisevoid}

Exclui todos os arquivos `.json` de `strata_storage/`. Os arquivos da subpasta temporária também são removidos. A pasta em si não é excluída.

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

Lista `strata_storage/`, desfaz o ajuste do nome de cada arquivo `.json` e retorna as chaves originais. Os arquivos temporários de `.strata-staging/` nunca entram nessa lista; uma chave cujo nome parece o de um arquivo temporário (por exemplo, `"backup.tmp"`) é armazenada com segurança e retornada por `keys()`.

Se `pattern` for informado, a lista retornada é filtrada por prefixo ou glob.

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

Soma o tamanho em bytes de todos os arquivos `.json` de `strata_storage/`.

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` é a soma em bytes das chaves, `detailed.values` é a soma em bytes dos valores serializados, e `detailed.metadata` cobre datas, tags e campos de metadados.

## Configuração {#configuration}

Hoje `FilesystemAdapter` não aceita opções no construtor. O nome da subpasta de armazenamento (`strata_storage`) e o da pasta temporária (`strata_storage/.strata-staging`) são fixos.

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## Notas por plataforma {#platform-notes}

### iOS {#ios}

Os arquivos ficam em `NSDocumentsDirectory`, a pasta de documentos do app, e por isso entram nos backups do iCloud por padrão. Se você armazena dados grandes ou que podem ser refeitos (caches, dados derivados), deixe os arquivos fora do backup definindo o valor `NSURLIsExcludedFromBackupKey` na pasta; o adaptador não faz isso sozinho.

### Android {#android}

Os arquivos ficam em `Context.getFilesDir()`, a área privada interna do app. Nenhuma permissão de sistema de arquivos é necessária (nem `READ_EXTERNAL_STORAGE` nem `WRITE_EXTERNAL_STORAGE`).

O adaptador Filesystem armazena os valores como JSON simples, sem criptografia própria. Para dados sensíveis, use o [adaptador Secure](./secure.md), que criptografa cada entrada com uma chave mantida no Android Keystore.

## Casos de uso {#use-cases}

### Guardar documentos grandes {#persisting-large-documents}

O adaptador Filesystem é mais prático para valores grandes demais para o Preferences (feito para valores pequenos) ou que combinam com um arquivo só: respostas de API em cache, rascunhos do usuário ou relatórios exportados.

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### Documentos off-line {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## Limitações {#limitations}

- **Sem hierarquia de subpastas**: todos os arquivos ficam em uma única pasta `strata_storage/`. As barras nos nomes das chaves viram sublinhados; não há pastas aninhadas por chave.
- **Sem transações**: ao contrário do SQLite, gravações simultâneas na mesma chave podem disputar entre si. Use o adaptador em um único contexto de execução por vez ou crie seu próprio bloqueio.
- **Mais lento que SQLite para muitas chaves pequenas**: cada chave exige uma ida e volta separada ao arquivo. Para leituras e gravações frequentes de valores pequenos, prefira o [adaptador SQLite](./sqlite.md).
- **Indisponível no navegador**: `isAvailable()` retorna `false` fora de um ambiente Capacitor.

## Veja também {#see-also}

- [Visão geral dos adaptadores](../README.md)
- [Adaptador SQLite](./sqlite.md): melhor para muitos pares pequenos de chave e valor
- [Guia da plataforma: iOS](../../../guides/platforms/ios.md)
- [Guia da plataforma: Android](../../../guides/platforms/android.md)
- [Guia de verificação em dispositivo](../../../guides/platforms/device-verification.md)
