---
description: "A referência da classe Strata: defineStorage(), o singleton storage padrão e new Strata(), depois cada método com parâmetros, valores de retorno e limites."
---

# API da classe Strata

A classe principal para trabalhar com o Strata Storage.

## Criar uma instância {#creating-an-instance}

Há três maneiras de obter uma instância pronta para trabalhar. A maioria dos apps deve usar `defineStorage()` ou o `storage` pronto de `strata-storage/default`; os dois registram os adaptadores web padrão e se inicializam no primeiro uso, então você nunca precisa chamar `initialize()`.

### `defineStorage(config?)`: recomendado {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

Retorna uma instância `Strata` pronta para uso, com memory, `localStorage`, `sessionStorage`, IndexedDB, cookies e a Cache API já registrados: a entrada independente de framework, no estilo do Zustand. Crie uma vez em qualquer lugar e importe em todos; nenhum Provider é necessário. Ela se inicializa no primeiro uso (cada operação espera internamente até estar pronta), então você pode chamar `get`/`set`/`subscribe` logo de início.

### Singleton `storage` padrão {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

Criado pela mesma fábrica de `defineStorage()`. Importá-lo não faz nenhuma E/S; a inicialização acontece no primeiro uso. `ensureInitialized()` é exportado ao lado dele, caso você queira garantir que está pronto antes de uma sequência de chamadas (é opcional e idempotente).

### `new Strata(config?)`: manual {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

Use o construtor diretamente quando quiser controle total sobre os adaptadores registrados. `registerWebAdapters(strata)` é exportado para registrar o mesmo conjunto web padrão em uma instância própria.

#### Parâmetros {#parameters}

- `config` (opcional): objeto de configuração. Veja [StrataConfig](./types.md#strataconfig). Os campos de recuperação novos na `2.5.0` (`integrity`, `durableWrites`, `mirror`, `autoBackup`) estão em [Recuperação e integridade](../features/recovery.md).

## Métodos {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

Inicializa uma instância explicitamente. `defineStorage()` e o singleton exportado se inicializam no primeiro uso; instâncias manuais precisam de adaptadores registrados antes do uso.

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

Lê um valor do armazenamento.

#### Parâmetros {#parameters-1}
- `key`: a chave a ler
- `options` (opcional): opções de armazenamento

#### Retorno {#returns}
O valor armazenado, ou `null` se não for encontrado

#### Exemplo {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set() {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

Grava um valor no armazenamento.

#### Parâmetros {#parameters-2}
- `key`: a chave sob a qual gravar
- `value`: o valor a gravar
- `options` (opcional): opções de armazenamento

#### Exemplo {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

O armazenamento nativo `secure` exige o registro dos adaptadores Capacitor. Criptografia e compressão exigem uma instância configurada para isso; veja os guias de [configuração nativa](../../guides/platforms/capacitor.md), [criptografia](../features/encryption.md) e [compressão](../features/compression.md).

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

Remove um valor do armazenamento.

#### Parâmetros {#parameters-3}
- `key`: a chave a remover
- `options` (opcional): opções de armazenamento

#### Exemplo {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

Verifica se uma chave existe no armazenamento.

#### Parâmetros {#parameters-4}
- `key`: a chave a verificar
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-1}
`true` se a chave existir, `false` se não

#### Exemplo {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

Apaga os dados do armazenamento.

#### Parâmetros {#parameters-5}
- `options` (opcional): opções de limpeza e de armazenamento

#### Exemplo {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys() {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

Obtém todas as chaves, com filtro opcional por padrão.

#### Parâmetros {#parameters-6}
- `pattern` (opcional): padrão string ou RegExp para filtrar as chaves
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-2}
Array com as chaves encontradas

#### Exemplo {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## API síncrona {#synchronous-api}

Para código de interface que precisa ler ou gravar sem `await`, o Strata repete as operações principais de forma síncrona. Adicionada na `2.5.0`.

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

Elas só funcionam em adaptadores síncronos: **`memory`, `localStorage`, `sessionStorage`, `cookies` e `url`**. Sem um `storage` explícito, `keysSync`/`clearSync` abrangem todos os adaptadores que aceitam chamadas síncronas. A busca recorre ao registro de adaptadores, então as chamadas síncronas funcionam mesmo antes de o `initialize()` assíncrono terminar.

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### Restrições {#constraints}

- Usar um adaptador só assíncrono (`indexedDB`, `cache`, `sqlite`, `filesystem`, `secure`, `preferences`) lança um `StorageError`; use a API assíncrona.
- `setSync` com `{ encrypt: true }` ou `{ compress: true }` lança um erro: criptografia e compressão são assíncronas por natureza. Use `await storage.set(...)`.
- `getSync` em um valor gravado com criptografia ou compressão lança um erro. Leia-o com `await storage.get(...)`.
- A API síncrona aceita TTL, tags e metadados.

### importRawSync() {#importrawsync}

Adota UMA entrada alheia de `localStorage` / `sessionStorage`, indicada pela chave física exata, em uma chave do Strata, e exclui a original. É o caminho de migração para dados gravados por outra coisa que não esta biblioteca (um `localStorage.setItem` direto, um store zustand anterior ao Strata), que a migração implícita de chaves antigas nunca adota, de propósito. Adicionado na `3.1.0`.

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- A string bruta é mantida como está (não é interpretada).
- Retorna a string adotada, ou `null` quando não havia nada a adotar ou `key` já tem um valor. Um valor que já existe em `key` prevalece, e nada é movido.
- Só `localStorage` e `sessionStorage` podem importar. Qualquer outro adaptador lança um `StorageError`.
- A origem só é removida depois que a gravação no destino dá certo. Desde a `3.1.1`, quando `keyPrefix: false` faz origem e destino serem a mesma chave física, o envelope recém-gravado é mantido (ISSUE-14).

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

Obtém informações sobre o tamanho do armazenamento.

#### Parâmetros {#parameters-7}
- `detailed` (opcional): incluir o detalhamento

#### Retorno {#returns-3}
Objeto com as informações de tamanho

#### Exemplo {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query() {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

Consulta o armazenamento com condições avançadas. As condições comparam o **valor decodificado**, com **nomes de campo simples** (por exemplo, `{ age: { $gte: 18 } }`); campos do envelope como `key`, `tags`, `created` e `expires` **não** podem ser consultados. Veja o modelo completo e os operadores na [API de consultas](../features/query.md) (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`).

#### Parâmetros {#parameters-8}
- `condition`: condições comparadas com o valor armazenado
- `options` (opcional): opções de armazenamento e de consulta (`sort`, `skip`, `limit`, `select`)

#### Retorno {#returns-4}
Array com os pares de chave e valor encontrados

#### Exemplo {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe() {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

Assina as mudanças do armazenamento.

#### Parâmetros {#parameters-9}
- `callback`: função chamada a cada mudança
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-5}
Função para cancelar a assinatura

#### Exemplo {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### Quais armazenamentos avisam de verdade {#which-backends-actually-deliver}

Sem `options`, a assinatura vale para todos os adaptadores registrados **capazes de emitir eventos de mudança**: `memory`, `localStorage`, `sessionStorage` e `url`. `indexedDB`, `cookies` e `cache` não têm aviso nativo de mudança e são ignorados; por isso uma assinatura sem escopo ouve menos armazenamentos do que os registrados. É o resultado esperado: um observador que ouve tudo o que sabe falar.

Indicar explicitamente um armazenamento não observável gera um aviso, porque uma assinatura que nunca vai disparar quase com certeza não é o que você queria:

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note Antes da 2.9.0
A forma sem escopo **lançava** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`, porque não ignorava os armazenamentos que não aceitam assinatura, e `indexedDB` está registrado em toda instância padrão. Como o erro subia por quem criava a assinatura, era comum impedir o app de iniciar. Limitar a `{ storage: 'localStorage' }` era a saída; ainda funciona e é mais preciso quando só um armazenamento importa.
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

Exporta os dados do armazenamento.

#### Parâmetros {#parameters-10}
- `options` (opcional): opções de exportação

#### Retorno {#returns-6}
Dados exportados em texto

#### Exemplo {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import() {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

Importa dados para o armazenamento.

#### Parâmetros {#parameters-11}
- `data`: dados a importar
- `options` (opcional): opções de importação

#### Exemplo {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot() {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

Cria um backup portátil e verificado de todos os dados armazenados. Adicionado na `2.5.0`. O texto retornado traz um manifesto (versão, data e hora, soma de verificação FNV-1a e a exportação completa com metadados), para que [`restore()`](#restore) consiga detectar um backup corrompido. Combine com `config.autoBackup` para snapshots agendados.

#### Retorno {#returns-7}
Uma string JSON com o manifesto de verificação e o conteúdo.

#### Exemplo {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

Restaura os dados a partir de uma string de [`snapshot()`](#snapshot). Adicionado na `2.5.0`. Confere a soma de verificação do manifesto e lança `IntegrityError` se o backup estiver corrompido. Uma string de exportação simples (sem manifesto) também é aceita e importada diretamente. O conteúdo de um snapshot é regravado com os envelopes completos, preservando TTL, tags, marcas de criptografia e somas de verificação.

#### Parâmetros {#parameters-12}
- `snapshot`: uma string gerada por `snapshot()` (ou uma string de `export()`)
- `options` (opcional): opções de importação

#### Exemplo {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

Veja em [Recuperação e integridade](../features/recovery.md) o conjunto completo de recuperação (integridade, gravações duráveis, espelhamento, backup automático).

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

Obtém o tempo de vida de uma chave.

#### Parâmetros {#parameters-13}
- `key`: a chave a verificar
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-8}
Milissegundos até a expiração, ou `null` se não houver TTL

#### Exemplo {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL() {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

Prolonga o TTL de uma chave.

#### Parâmetros {#parameters-14}
- `key`: a chave a prolongar
- `extension`: milissegundos a somar ao TTL atual
- `options` (opcional): opções de armazenamento

#### Exemplo {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

Torna uma chave permanente (remove o TTL).

#### Parâmetros {#parameters-15}
- `key`: a chave a tornar permanente
- `options` (opcional): opções de armazenamento

#### Exemplo {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring() {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

Obtém os itens que expiram dentro de uma janela de tempo.

#### Parâmetros {#parameters-16}
- `timeWindow`: milissegundos à frente a considerar
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-9}
Array com os itens prestes a expirar

#### Exemplo {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired() {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

Dispara à mão a limpeza dos itens expirados.

#### Parâmetros {#parameters-17}
- `options` (opcional): opções de armazenamento

#### Retorno {#returns-10}
Número de itens removidos

#### Exemplo {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

Gera uma senha aleatória segura.

#### Parâmetros {#parameters-18}
- `length` (opcional): tamanho da senha (padrão: 32)

#### Retorno {#returns-11}
A senha gerada

#### Exemplo {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

Calcula o hash SHA-256 dos dados.

#### Parâmetros {#parameters-19}
- `data`: os dados

#### Retorno {#returns-12}
Hash em hexadecimal

#### Exemplo {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

Obtém a lista de tipos de armazenamento disponíveis.

#### Retorno {#returns-13}
Array com os nomes dos tipos disponíveis

#### Exemplo {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

Obtém as capacidades dos adaptadores de armazenamento.

#### Parâmetros {#parameters-20}
- `storage` (opcional): um tipo de armazenamento específico

#### Retorno {#returns-14}
Objeto de capacidades, ou um mapa de todas elas

#### Exemplo {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close() {#close}

```typescript
async close(): Promise<void>
```

Fecha todas as conexões de armazenamento e libera os recursos.

#### Exemplo {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## Funções de fábrica {#factory-functions}

São exportações do módulo (não métodos estáticos da classe).

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

Cria uma instância `Strata` com os adaptadores web padrão já registrados. É a entrada recomendada; veja [Criar uma instância](#creating-an-instance).

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

Registra os adaptadores memory, `localStorage`, `sessionStorage`, IndexedDB, cookies e Cache API em uma instância existente e a retorna para encadear. `defineStorage()` usa esta função internamente; chame-a diretamente para adicionar o conjunto web padrão a um `new Strata(...)` que você mesmo configurou.

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

Exportada de `strata-storage/default`. Força a inicialização do singleton `storage` padrão e espera até ele estar pronto. Opcional (toda operação já espera sozinha) e idempotente.

## Eventos {#events}

A classe Strata emite eventos pelo sistema de assinaturas:

- `set` - quando um valor é gravado
- `remove` - quando um valor é removido  
- `clear` - quando o armazenamento é apagado
- `expire` - quando um item expira

## Tratamento de erros {#error-handling}

Todos os métodos assíncronos podem lançar erros. Veja os detalhes em [Classes de erro](./errors.md).

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## Próximos passos {#next-steps}

- Conheça as [opções de armazenamento](./types.md#storageoptions)
- Conheça os [adaptadores de armazenamento](../adapters/README.md)
- Leia sobre o [tratamento de erros](./errors.md)
