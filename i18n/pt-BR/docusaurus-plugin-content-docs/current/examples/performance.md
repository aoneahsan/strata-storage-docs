---
title: "Medir o trabalho de armazenamento"
topics: [examples, performance]
description: "Meça leituras, gravações e consultas do Strata Storage no seu próprio app, com uma amostra limitada por adaptador e dispositivo, não com testes alheios."
---

# Medir o trabalho de armazenamento

A velocidade do armazenamento depende do adaptador, do navegador ou dispositivo, do tamanho dos valores e do resto do seu app. Meça a gravação e a leitura que você realmente usa. A API do Strata não tem método `setMany()` nem configuração `indexedDB.indexes`.

- [Medir uma amostra limitada](#measure)
- [Escolher o caminho de armazenamento](#path)
- [Custo das consultas](#query)

<a id="measure"></a>
## ⏱️ Medir uma amostra limitada {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

Rode isto em cada navegador de destino, com valores representativos. `writeMilliseconds` e `readMilliseconds` são medidas daquela execução, não uma promessa de velocidade do pacote. Apague as chaves de amostra quando a medição terminar.

<a id="path"></a>
## 🗂️ Escolher o caminho de armazenamento {#path}

`memory` perde os valores ao recarregar. `localStorage` grava de forma síncrona no navegador. `indexedDB` é um armazenamento assíncrono do navegador. Defina o adaptador explicitamente quando a persistência dos dados importa:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

A compressão é opcional. Ela só roda quando a instância está configurada para isso e pode manter um valor sem compressão se o resultado não ficar menor:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

Troque o `articleText` de exemplo pelo valor do seu app. Compare uma gravação e uma leitura representativas com a compressão ligada e desligada antes de ativá-la para uma carga de trabalho.

<a id="query"></a>
## 🔎 Custo das consultas {#query}

`storage.query()` varre as chaves do adaptador escolhido e decodifica cada valor antes de comparar. O Strata não expõe índices do IndexedDB nem índices SQL na sua API de chave e valor. Use uma consulta no servidor para conjuntos grandes ou compartilhados; mantenha as consultas locais limitadas e meça-as no dispositivo de destino.
