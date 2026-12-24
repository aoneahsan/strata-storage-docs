---
title: "Salvar o rascunho de um formulário"
topics: [examples, forms]
description: "Salve, restaure e descarte um pequeno rascunho de formulário com o Strata Storage, agende o salvamento e deixe senhas e dados de pagamento de fora."
---

# Salvar o rascunho de um formulário

Um rascunho local pode restaurar pequenos campos de texto depois de recarregar a página. Ele não envia o formulário nem salva arquivos em um servidor. Deixe senhas, dados de pagamento e outros campos sensíveis fora do rascunho no navegador.

- [Operações do rascunho](#draft)
- [Agendar um salvamento](#schedule)
- [Limite da recuperação](#boundary)

<a id="draft"></a>
## 📝 Operações do rascunho {#draft}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'profile-form' });
const draftOptions = { storage: 'localStorage' as const };

type Fields = { displayName: string; bio: string };
type Draft = { fields: Fields; updatedAt: number };

async function saveDraft(fields: Fields): Promise<void> {
  await storage.set('draft', {
    fields,
    updatedAt: Date.now(),
  } satisfies Draft, draftOptions);
}

async function loadDraft(): Promise<Draft | null> {
  return storage.get<Draft>('draft', draftOptions);
}

async function discardDraft(): Promise<void> {
  await storage.remove('draft', draftOptions);
}
```

Chame `loadDraft()` antes de preencher os campos do formulário. `null` significa que não há rascunho salvo. Espere `saveDraft()` terminar antes de dizer ao usuário que o rascunho foi salvo.

<a id="schedule"></a>
## ⏱️ Agendar um salvamento {#schedule}

```typescript
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<void> = Promise.resolve();

function scheduleDraftSave(
  fields: Fields,
  onFailure: (error: unknown) => void,
): void {
  clearTimeout(saveTimer);
  const snapshot = { ...fields };
  saveTimer = setTimeout(() => {
    writes = writes.then(() => saveDraft(snapshot)).catch(onFailure);
  }, 500);
}

function stopDraftAutoSave(): void {
  clearTimeout(saveTimer);
}
```

Chame `scheduleDraftSave()` depois que um campo mudar e `stopDraftAutoSave()` quando a tela do formulário fechar. A Promise enfileirada serializa as gravações, para que um salvamento antigo não termine depois de um mais novo. Uma gravação ainda pode falhar; mantenha o formulário visível e ofereça uma nova tentativa em vez de afirmar que deu certo.

<a id="boundary"></a>
## ⚠️ Limite da recuperação {#boundary}

A cota e a disponibilidade do `localStorage` variam conforme o navegador. Teste a restauração depois de recarregar e depois de uma gravação que falhou. O envio do formulário é confirmado pelo seu servidor, e o envio de um arquivo precisa de um identificador próprio emitido pelo servidor e de um protocolo de nova tentativa; uma porcentagem de progresso armazenada não consegue retomar bytes sozinha.
