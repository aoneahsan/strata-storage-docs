---
title: "Verificação do armazenamento nativo em dispositivo"
topics: [capacitor, ios, android, testing]
description: "Verifique os adaptadores nativos do Strata Storage em um app iOS ou Android instalado: app no Capacitor 9, sincronização e testes de gravar, ler e reiniciar."
---

# Verificar o armazenamento nativo em um dispositivo

> **Para quem:** o autor do pacote (ou alguém que contribui e tem Xcode e Android Studio).
>
> **Para quê:** as verificações de qualidade (tipos + build + lint) cobrem a camada JS/TS, mas não alcançam a ponte nativa. Toda mudança no código Swift do iOS ou Java do Android precisa ser verificada à mão em um simulador ou dispositivo real. Este guia traz as etapas exatas e os resultados esperados, para que nada seja esquecido.
>
> **Abrange a 5.x:** um app Capacitor 9 com a API 26 ou mais recente do Android e compile SDK 37, ou iOS 16 ou mais recente.

---

## Conteúdo {#contents}

1. [Por que a verificação nativa não pode ser automatizada](#1-why-native-verification-cannot-be-automated)
2. [Preparar o app de teste](#2-host-app-setup)
3. [Matriz de testes](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 `isAvailable` por tipo de armazenamento](#35-isavailable-per-storage-type)
4. [Lista de conferência: esperado e obtido](#4-expected-vs-actual-checklist)
5. [Solução de problemas](#5-troubleshooting)

---

## 1. Por que a verificação nativa não pode ser automatizada {#1-why-native-verification-cannot-be-automated}

A ponte do Capacitor serializa cada chamada de JavaScript para um método nativo registrado em `StrataStoragePlugin.m`. Em qualquer ambiente web/Node, `isCapacitor()` retorna `false` e toda chamada `StrataStorage.*` vai para a alternativa web; não há como iniciar um ambiente iOS ou Android fora de um dispositivo real ou simulador.

Isso significa que quatro coisas não podem ser verificadas fora de um dispositivo real:

- **SQLite com vários armazenamentos**: se duas instâncias de `SqliteAdapter` com valores diferentes de `database`/`table` produzem tabelas fisicamente separadas em disco.
- **Forma do valor na gravação e leitura**: se o `get` nativo retorna o envelope `StorageValue` completo (com `created`, `updated`, `expires`, `tags`, `metadata`), e não só o valor interno.
- **`size(true)`**: se o lado nativo preenche o detalhamento em bytes `detailed.keys / values / metadata`.
- **Filesystem**: se leituras e gravações realmente chegam ao diretório de documentos do app nas duas plataformas.

A macro CAP_PLUGIN em `StrataStoragePlugin.m` é o ponto de registro: se um método falta nessa lista, toda chamada JS a ele retorna `undefined` sem avisar. Confira primeiro essa lista quando um método parecer indisponível.

---

## 2. Preparar o app de teste {#2-host-app-setup}

Você precisa de um app Capacitor que tenha `strata-storage` como dependência local. O app de demonstração em `example-apps/demo-app/` é a escolha de referência. Se preferir um app de teste limpo, as etapas abaixo criam um do zero.

### 2.1 Criar (ou reaproveitar) um app Capacitor {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 Apontar para a sua versão local do strata-storage {#22-point-to-your-local-build-of-strata-storage}

Compile primeiro o pacote e use uma referência `file:`, para que o app veja exatamente o seu código nativo.

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 Adicionar as plataformas nativas (pule se já existirem) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 Sincronizar {#24-sync}

Sincronize toda vez que recompilar o `strata-storage` ou mexer em um arquivo nativo.

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` copia o bundle JS compilado e o plugin nativo para os projetos Xcode e Gradle. Ele não instala o CocoaPods.

### 2.5 iOS: CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

Se o projeto usa o Swift Package Manager em vez do CocoaPods, abra `ios/App/App.xcodeproj` no Xcode, vá em **File > Packages > Resolve Package Versions** e espere a resolução terminar.

Com o CocoaPods, abra o workspace, nunca o `.xcodeproj`:

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Escolha um simulador ou um dispositivo conectado na barra do Xcode e clique em **Run** (⌘R).

### 2.6 Android: sincronização do Gradle {#26-android--gradle-sync}

```bash
npx cap open android
```

O Android Studio abre. Espere o **Gradle sync** terminar (barra de progresso embaixo). Se falhar, use **Build > Sync Project with Gradle Files** e veja os erros no painel **Build**.

Escolha um emulador ou um dispositivo conectado na lista e clique em **Run** (o triângulo verde).

### 2.7 Ligar o script de teste ao app {#27-plumbing-the-test-script-into-the-app}

O mais simples é adicionar ao app um botão que chama uma função `runStorageTests()` e mostra os resultados em um elemento `<pre>` visível ou no log nativo. Os trechos do §3 são funções assíncronas independentes, que você pode chamar por esse botão. Use `console.log` (visível no console do dispositivo no Xcode e no `adb logcat`) para registrar sucessos e falhas enquanto percorre a matriz.

---

## 3. Matriz de testes {#3-test-matrix}

Todos os trechos usam `defineStorage()` de `strata-storage`. Importe no início do seu arquivo de teste:

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

Cada seção é independente. Você pode rodá-las em qualquer ordem e uma por uma.

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**Armazenamento nativo:** `NSUserDefaults` no iOS, `SharedPreferences` no Android. Os dados continuam depois de reiniciar o app, mas não são criptografados. Não guarde tokens nem credenciais aqui.

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**Resultados esperados:**

| Etapa | Esperado |
|------|----------|
| `get` depois de `set` | Retorna `'hello-native'` (string, não null) |
| `keys` | O array inclui as duas chaves gravadas |
| `keys` depois de `remove` | `pref_key_a` ausente; as outras chaves presentes |
| `keys` depois de `clear` | Array vazio `[]` |

**Teste de persistência:** pare o app por completo (deslize para fechar no iOS, force a parada no Android), abra-o de novo e chame `storage.get('pref_test_key', { storage: 'preferences' })` antes de chamar `clear`. Ele ainda deve retornar `'hello-native'`.

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**Armazenamento nativo:** Keychain do iOS (`SecItemAdd`/`SecItemCopyMatching`); no Android, AES-256-GCM com chaves geradas no Android Keystore. O seu app não fornece nenhuma chave.

**Nota sobre Android:** o Strata Storage 5.x compila com a API 37. Se o Gradle sync falhar, confira as ferramentas do Capacitor 9 e o compile SDK do app antes de tentar de novo **File > Sync Project with Gradle Files** no Android Studio.

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**Persistência depois de reiniciar o app:** é a propriedade mais importante do adaptador Secure. Depois de chamar `set`, force o encerramento do app e abra-o de novo. Então:

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**Resultados esperados:**

| Etapa | Esperado |
|------|----------|
| `get` depois de `set` | Retorna exatamente a string secreta |
| `keys` | Contém `'secure_token'` |
| `get` depois de `remove` | Retorna `null` |
| `get` depois de reiniciar o app | Retorna exatamente a string secreta (o Keychain / Android Keystore sobreviveu ao reinício) |

#### 3.2b Android: atualizar a partir da 4.x {#32b-android-upgrading-from-4x}

A versão 4.x guardava os valores seguros no `EncryptedSharedPreferences` do Jetpack. A 5.x os guarda em um arquivo próprio, criptografado com chaves do Android Keystore, e move cada valor antigo na primeira vez que ele é lido.

1. Instale uma versão do app que use `strata-storage@4.0.1` e grave `secure_token` com o trecho acima.
2. Instale por cima uma versão que use a 5.x. Não desinstale entre as duas, porque isso apaga os dados.
3. Leia `secure_token`. Ele deve retornar o mesmo segredo.
4. Force a parada do app, abra-o de novo e leia mais uma vez. Agora o valor vem do novo arquivo.

#### 3.2c Android: depois de uma restauração {#32c-android-after-a-restore}

Um backup pode trazer de volta o arquivo criptografado, mas nunca a chave dele. Leia um valor seguro na instalação restaurada: `get()` deve ser rejeitado com `StorageReadError` (`code: 'STORAGE_READ_FAILED'`). Um `null` aqui significaria "nada armazenado", o que não é verdade.

---

### 3.3 SQLite {#33-sqlite}

Há quatro coisas a verificar: (a) o envelope `StorageValue` completo sobrevive à gravação e leitura, (b) a expiração do TTL retorna null depois do prazo, (c) duas instâncias do adaptador com `database`/`table` diferentes não compartilham dados e (d) `size(true)` retorna o detalhamento `detailed`.

#### 3.3a Gravação e leitura com tags, TTL e metadados {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**O que se verifica:** o `get` nativo retorna o objeto `StorageValue<T>` completo, não os bytes brutos da coluna. O adaptador JS faz `result.value as StorageValue<T>`; se o lado nativo devolver só o valor interno, todas as verificações de forma acima falham.

#### 3.3b Expiração do TTL {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c Isolamento entre armazenamentos {#33c-multi-store-isolation}

Este é o centro do contrato: duas instâncias de `SqliteAdapter` com parâmetros `database` ou `table` diferentes devem corresponder a tabelas físicas separadas e nunca misturar dados.

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**O que se verifica:** o código nativo usa o `database` e a `table` que recebe, então `alpha.db` e `beta.db` são arquivos distintos em disco. Se os ignorasse, os dois retornariam o valor gravado por último.

#### 3.3d Forma de `size(true)` {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**Forma esperada de `info`:**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

Os valores exatos em bytes variam conforme o dispositivo e o conteúdo das linhas; o que importa é que os três campos de `detailed` estejam presentes e não sejam negativos.

---

### 3.4 Filesystem {#34-filesystem}

**Armazenamento nativo:** um arquivo JSON por chave, gravado em um subdiretório próprio da área isolada do app:

- iOS: `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android: `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

O envelope `StorageValue` completo é serializado em JSON e gravado como conteúdo do arquivo. `keys()` lista o diretório. `size()` soma o tamanho dos arquivos.

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**Verificação física do arquivo (opcional, mas recomendada):**

No simulador iOS, você pode confirmar que o arquivo existe pela janela de dispositivos do Xcode: **Window > Devices and Simulators**, escolha o simulador, clique no ícone de ajustes ao lado do app e em **Download Container**. Descompacte o `.xcappdata` e procure `AppData/Documents/strata_storage/fs_doc.json`.

No emulador Android, use o **Device File Explorer** do Android Studio (painel inferior direito): vá até `data/data/<your.app.id>/files/strata_storage/`. Depois de um `set` bem-sucedido, `fs_doc.json` deve aparecer ali.

---

### 3.5 `isAvailable` por tipo de armazenamento {#35-isavailable-per-storage-type}

Chame `isAvailable()` em cada adaptador antes de rodar a matriz completa, para confirmar que a ponte do plugin está ligada. Se algum retornar `false` sem motivo aparente, veja o §5 Solução de problemas.

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**Matriz esperada por plataforma:**

| Tipo de armazenamento | Simulador iOS | Dispositivo iOS real | Emulador Android | Dispositivo Android real |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

`isAvailable()` retorna `false` na plataforma web (sem Capacitor), de propósito; `isCapacitor()` protege a verificação. Rodar estes testes em uma aba do navegador sempre retorna `false`.

---

## 4. Lista de conferência: esperado e obtido {#4-expected-vs-actual-checklist}

Imprima ou copie esta tabela. Marque cada célula conforme percorre a matriz em cada plataforma. Uma célula está verde quando todas as chamadas `console.assert` passam e o log mostra `PASS <section>`.

| Teste | Simulador iOS | Dispositivo iOS real | Emulador Android | Dispositivo Android real |
|---|:---:|:---:|:---:|:---:|
| **isAvailable: preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable: filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences: persistência depois de reiniciar** | ☐ | ☐ | ☐ | ☐ |
| **Secure: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure: remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure: persistência depois de reiniciar** | ☐ | ☐ | ☐ | ☐ |
| **Secure: um valor gravado pela 4.x é lido depois da atualização** | — | — | ☐ | ☐ |
| **Secure: depois de uma restauração, `get` lança erro e não retorna null** | — | — | ☐ | ☐ |
| **SQLite: gravação e leitura do valor (forma do envelope)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: expiração do TTL retorna null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: isolamento entre armazenamentos** | ☐ | ☐ | ☐ | ☐ |
| **SQLite: forma de size(true)** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem: arquivo visível no diretório Documents** | ☐ | ☐ | ☐ | ☐ |

---

## 5. Solução de problemas {#5-troubleshooting}

### Plugin não registrado: toda chamada retorna `undefined` {#plugin-not-registered--every-call-returns-undefined}

A camada JavaScript recebe `undefined` de todas as chamadas nativas quando falta um método na macro `CAP_PLUGIN` de `StrataStoragePlugin.m` ou quando o arquivo não foi compilado no target nativo. Confira:

1. Abra `ios/Plugin/StrataStoragePlugin.m` e confirme que o método chamado aparece no bloco `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)`. A lista completa deve ser:
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   As operações de Filesystem passam pelos métodos genéricos `get/set/remove/clear/keys/size` com `storage: 'filesystem'`; não exigem entradas CAP_PLUGIN separadas.
2. Rode `npx cap sync ios` de novo para forçar a cópia do `.m` atualizado no projeto Xcode, limpe o build (**Product > Clean Build Folder**, ⇧⌘K) e recompile.

### iOS: `pod install` falha ou o plugin não é encontrado {#ios-pod-install-fails-or-plugin-not-found}

- Confirme que `strata-storage` aparece em `ios/App/Podfile` (projetos com CocoaPods) depois do `cap sync`. Se não aparecer, verifique se `node_modules/strata-storage/StrataStorage.podspec` existe e é válido.
- Rode `pod repo update` e depois `pod install` de novo se o cache do repositório estiver antigo.
- Com SPM: confirme que a referência local na lista de pacotes do Xcode aponta para o diretório `strata-storage` certo. Depois de um novo `yarn build`, pode ser preciso limpar o cache do SPM em **File > Packages > Reset Package Caches**.

### Android: `isAvailable()` retorna `false` para `secure` {#android-isavailable-returns-false-for-secure}

O Strata Storage 5.x exige a API 26 ou mais recente. Confirme o SDK mínimo mesclado do app e use uma imagem de emulador com API 26+.

Se o app ainda compila abaixo da API 37, atualize a configuração Android dele e sincronize de novo:

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android: `StorageReadError` para uma chave que "não está neste dispositivo" {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

Os dados do app voltaram de um backup, e o Android nunca faz backup da chave que os criptografou. Esses valores não podem mais ser lidos. Apague o armazenamento seguro e peça para a pessoa entrar na conta mais uma vez:

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite com vários armazenamentos: os dois retornam o mesmo valor {#sqlite-multi-store-both-stores-return-the-same-value}

Os métodos nativos `get`/`set`/`clear`/`keys` recebem `database` e `table` do objeto de opções JS. Se os dois armazenamentos ainda colidem, registre no código nativo as opções brutas da chamada Capacitor para confirmar que os parâmetros chegam. No Android é `call.getString("database")` no código Java; no iOS, `call.getString("database")` no código Swift. Um retorno `nil` significa que o adaptador JS não está passando o parâmetro.

### Filesystem: `isAvailable()` retorna `false` {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` chama `StrataStorage.isAvailable({ storage: 'filesystem' })` pelo plugin. O código nativo deve tratar o caso `'filesystem'` explicitamente e retornar `{ available: true }`. Sem um ramo `filesystem`, ele acaba em erro ou retorna `false`. Confirme que a tabela de despacho nativa cobre os quatro tipos de armazenamento.

### Xcode: classe `StrataStoragePlugin` não encontrada na execução {#xcode-stratastorageplugin-class-not-found-at-runtime}

Limpe os dados derivados: no Xcode, vá em **Product > Clean Build Folder** (⇧⌘K), exclua `~/Library/Developer/Xcode/DerivedData` e recompile. Se a classe ainda não for encontrada, confirme que `StrataStoragePlugin.swift` está na fase de build **Compile Sources** do target.

