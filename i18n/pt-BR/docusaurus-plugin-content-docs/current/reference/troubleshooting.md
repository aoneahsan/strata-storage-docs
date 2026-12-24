---
title: "Solução de problemas do Strata Storage"
topics: [troubleshooting, capacitor]
description: "Resolva problemas do Strata Storage: instalação e avisos peer, erros de execução, navegador, iOS e Android, chamadas lentas, dados perdidos e TypeScript."
---

# Solução de problemas

Problemas comuns ao usar o Strata Storage e como resolvê-los.

## Sumário {#table-of-contents}

- [Problemas de instalação](#installation-issues)
- [Erros de execução](#runtime-errors)
- [Problemas por plataforma](#platform-specific-issues)
- [Problemas de desempenho](#performance-issues)
- [Problemas de persistência dos dados](#data-persistence-issues)
- [Problemas de TypeScript](#typescript-issues)

## Problemas de instalação {#installation-issues}

### Pacote não encontrado {#package-not-found}

**Problema**: `npm install strata-storage` falha com um erro de pacote não encontrado.

**Solução**:
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Avisos de dependências peer {#peer-dependency-warnings}

**Problema**: avisos sobre dependências peer ausentes.

**Solução**: as dependências peer são opcionais. Instale só as que você precisa:

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### Erros de build durante a instalação {#build-errors-during-installation}

**Problema**: erros de build do módulo nativo no iOS/Android.

**Solução**:
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## Erros de execução {#runtime-errors}

### "Storage not initialized" {#storage-not-initialized}

**Problema**: uma instância `Strata` criada à mão não tem adaptadores registrados, ou o adaptador pedido não está disponível.

**Solução**: use `defineStorage()` para os adaptadores web padrão. Ela se inicializa sob demanda:

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### "Failed to get key … is not valid JSON" no console {#failed-to-get-key--is-not-valid-json-in-the-console}

**Sintoma.** A cada carregamento de página, um ou mais destes:

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**Corrigido na 2.9.0: atualize.** `yarn up strata-storage` (ou `npm i strata-storage@latest`). Sem mudança de código nem migração: as suas chaves ficam exatamente onde estão.

**O que acontecia.** `localStorage` e `sessionStorage` são compartilhados com todos os outros scripts da origem, e o prefixo dos adaptadores web era vazio antes da 3.0.0; o teste pelo nome correspondia a todas as chaves da origem, inclusive as de terceiros. O adaptador interpretava cada uma como JSON e informava a falha no nível `error`. `_cltk` é a chave de sessão do Microsoft Clarity; o gatilho costuma ser uma tag de analytics, não o seu código. Quem enviava o log ao Sentry recebia um relato por chave alheia a cada varredura.

Mais duas consequências, encerradas pela mesma correção: `keys()` retornava chaves que a biblioteca nunca gravou, e a varredura de TTL podia **excluir** uma chave alheia cujo JSON trazia por acaso um `expires` vencido.

**Depois da 2.9.0**, um adaptador só considera uma chave sua quando o valor armazenado é um envelope `StorageValue`. As chaves alheias são ignoradas em silêncio: um valor que não é nosso mostra que a chave pertence a outra pessoa, não que houve um erro. Para ver o que é ignorado:

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**Se você ainda não pode atualizar**, suba o nível mínimo do log para que a saída `error` seja suprimida (`setLogLevel('silent')`; note que isso também cala erros reais), ou construa `Strata` diretamente e registre só os adaptadores que usa. Nenhum dos dois é necessário na 2.9.0.

### "Operation 'subscribe' is not supported by indexedDB adapter" {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**Sintoma.** `storage.subscribe(cb)` sem opções lança um erro e muitas vezes impede o app de iniciar:

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**Corrigido na 2.9.0: atualize.** A forma sem escopo se estendia a todos os adaptadores registrados, e `indexedDB`, `cookies` e `cache` não conseguem emitir eventos de mudança; por isso a forma documentada, "ouvir todos os adaptadores", falhava em toda instância padrão. Os armazenamentos não observáveis agora são ignorados, e você recebe um observador ligado aos que sabem falar.

**Saída antes da 2.9.0** (ainda válida, e mais precisa quando só um armazenamento importa):

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**Problema**: a cota de armazenamento do navegador foi ultrapassada.

**Solução**: `localStorage` e `sessionStorage` comportam cerca de 5 MB por origem. Guarde valores maiores no IndexedDB e remova o que expirou antes de tentar de novo:

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**Problema**: a criptografia ou a descriptografia falha.

**Solução**:

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**Problema**: o adaptador de armazenamento pedido não está disponível.

**Solução**:

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## Problemas por plataforma {#platform-specific-issues}

### Problemas em navegadores {#web-browser-issues}

#### Modo privado/anônimo {#privateincognito-mode}

**Problema**: o armazenamento não funciona na navegação privada.

**Solução**: use o adaptador memory como alternativa:

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### localStorage desativado no Safari {#safari-localstorage-disabled}

**Problema**: o localStorage está desativado nos ajustes de privacidade do Safari.

**Solução**: a passagem para uma alternativa é automática; você também pode configurá-la:

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### Problemas entre origens {#cross-origin-issues}

**Problema**: não é possível acessar o armazenamento a partir de outra origem.

**Solução**: o navegador mantém separado o armazenamento de cada origem. Passe o valor com `postMessage`, indique a origem de destino e confira a origem do que você recebe:

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### Problemas no iOS {#ios-issues}

#### A leitura do Keychain falha depois de reiniciar {#keychain-read-fails-after-a-restart}

**Problema**: o adaptador `secure` lança `StorageReadError` no iOS.

**Solução**: os itens do Keychain não podem ser lidos até o dispositivo ser desbloqueado uma vez depois de reiniciar. Se o seu app roda em segundo plano, tente de novo quando ele voltar para a frente. Não trate o erro como "nada armazenado". O Strata não pede permissão para o Face ID; por isso `Info.plist` não precisa de nenhuma entrada para ele.

#### Dados perdidos depois de atualizar o app {#data-lost-after-app-update}

**Problema**: os dados somem depois da atualização do app.

**Solução**: os valores guardados no armazenamento da própria WebView podem ser apagados pelo sistema. Em um app nativo, mantenha em um adaptador nativo o que precisa durar:

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### Não é possível abrir o banco SQLite {#sqlite-database-cant-be-opened}

**Problema**: não é possível criar nem acessar o banco SQLite.

**Solução**: o Strata cria o banco no diretório de documentos do app; não há caminho para definir. Rode `npx cap sync`, recompile o app e leia a mensagem nativa no erro.

### Problemas no Android {#android-issues}

#### A criptografia do SharedPreferences falha {#sharedpreferences-encryption-fails}

**Problema**: o adaptador `secure` lança um erro.

**Solução**: o Strata Storage 5.x exige a API 26 ou mais recente do Android. Confira a versão do Android do app instalado e o `minSdk` mesclado e depois examine a exceção nativa do adaptador secure. Não tente de novo com dados sensíveis em um adaptador sem criptografia.

Um `StorageReadError` dizendo que os dados foram criptografados com uma chave que "não está neste dispositivo" significa que os dados do app foram restaurados de um backup; o Android nunca faz backup da chave. Chame `await storage.clear({ storage: 'secure' })` e peça para a pessoa entrar na conta de novo.

#### Banco SQLite bloqueado {#sqlite-database-locked}

**Problema**: erro de banco de dados bloqueado.

**Solução**: crie uma só instância e importe-a onde precisar:

```typescript
// storage.ts
export const storage = defineStorage();
```

## Problemas de desempenho {#performance-issues}

### Gravações lentas {#slow-writes}

**Problema**: gravar dados é lento.

**Solução**: inicie juntas as gravações independentes e desligue a compressão para valores pequenos:

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### Leituras lentas {#slow-reads}

**Problema**: ler dados é lento.

**Solução**: leia juntas as chaves independentes e mantenha no estado do seu app um valor que você lê com frequência. Uma consulta lê todos os registros do armazenamento; use `get()` quando souber a chave:

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### Uso alto de memória {#high-memory-usage}

**Problema**: o app usa memória demais.

**Solução**: dê ao adaptador memory um limite em bytes e guarde os valores grandes no IndexedDB ou no SQLite:

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## Problemas de persistência dos dados {#data-persistence-issues}

### Os dados não persistem {#data-not-persisting}

**Problema**: os dados somem depois de recarregar a página.

**Solução**:

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### Dados perdidos depois de atualizar o navegador {#data-lost-after-browser-update}

**Problema**: uma atualização do navegador apaga o armazenamento.

**Solução**: use vários locais de armazenamento:

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### O TTL não faz os dados expirarem {#ttl-not-expiring-data}

**Problema**: os dados não são removidos automaticamente depois do TTL.

**Solução**: confirme que a limpeza do TTL está ativada:

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## Problemas de TypeScript {#typescript-issues}

### Erros de tipo {#type-errors}

**Problema**: erros de tipo do TypeScript.

**Solução**:

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### Definições de tipos ausentes {#missing-type-definitions}

**Problema**: erros de importação ou tipos ausentes.

**Solução**:

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### Tipos das integrações com frameworks {#framework-integration-types}

**Problema**: erros de tipo no React/Vue/Angular.

**Solução**:

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## O problema continua? {#still-having-issues}

Se você ainda tem problemas:

1. **Consulte as perguntas frequentes**: [Perguntas frequentes](./faq.md)
2. **Percorra a documentação**: [Documentação](https://stratastorage-docs.aoneahsan.com)
3. **Ative o modo debug**:
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **Fale com a gente**: [Informar um problema](https://stratastorage.aoneahsan.com/contact)

Ao informar um problema, inclua:
- A versão do Strata Storage
- A plataforma (web/iOS/Android)
- A versão do navegador ou do sistema
- Um código mínimo que reproduza o problema
- As mensagens de erro e os stack traces
- O que você já tentou

## Obter ajuda {#getting-help}

- **Contato / informar um problema**: [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **Documentação**: [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **E-mail**: aoneahsan@gmail.com
