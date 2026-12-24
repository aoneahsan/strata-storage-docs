---
description: "O adaptador memory do Strata Storage guarda valores em um Map JavaScript que esvazia ao recarregar: prévias, testes e código de servidor, com limite opcional."
---

# Adaptador Memory

O adaptador memory guarda valores em um `Map` do JavaScript. Os valores somem quando a página ou o processo recarrega. Use-o para dados que você consegue gerar de novo, prévias de vida curta e testes.

## Usar {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` registra memory junto com os adaptadores padrão do navegador. Uma instância manual `new Strata()` precisa de um `MemoryAdapter` registrado antes do uso.

## Configurar um limite {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` é um limite configurado em bytes, não uma alocação padrão nem uma capacidade medida. Uma gravação que o ultrapassa lança um erro; o adaptador não descarta entradas antigas. Sem um limite configurado, o limite prático é a memória heap disponível para o JavaScript.

## Expiração e consultas {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` compara o valor decodificado, não os metadados internos do Strata. Os nomes de campo da condição são campos do valor que você armazenou. Veja os operadores na [API de consultas](../../features/query.md).

Para remover só uma família de chaves, use um filtro aceito por `clear`:

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

No nível do adaptador, leituras e gravações em memória são síncronas, e o Strata também oferece métodos assíncronos. O desempenho depende do tamanho dos valores e do app em volta; meça a carga real em vez de supor uma latência fixa.

## Limites {#limits}

- Recarregar ou reiniciar esvazia o adaptador.
- Outra aba ou outro processo tem um mapa de memória separado.
- O adaptador não tem API de transação atômica nem política de descarte automático.
- Use um adaptador persistente quando o valor precisar sobreviver a um recarregamento.
