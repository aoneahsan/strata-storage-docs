---
title: "Сохранение черновика формы"
topics: [examples, forms]
description: "Сохраняйте, восстанавливайте и удаляйте небольшой черновик формы со Strata Storage, откладывайте запись и не держите в черновике пароли и платёжные данные."
---

# Сохранение черновика формы

Локальный черновик восстановит небольшие текстовые поля после перезагрузки. Он не отправляет форму и не сохраняет файлы на сервере. Пароли, платёжные данные и другие чувствительные поля в черновике браузера хранить нельзя.

- [Операции с черновиком](#draft)
- [Отложенное сохранение](#schedule)
- [Граница восстановления](#boundary)

<a id="draft"></a>
## 📝 Операции с черновиком {#draft}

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

Вызовите `loadDraft()`, прежде чем заполнять поля формы. `null` означает, что сохранённого черновика нет. Дождитесь `saveDraft()`, прежде чем сообщать пользователю, что черновик сохранён.

<a id="schedule"></a>
## ⏱️ Отложенное сохранение {#schedule}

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

Вызывайте `scheduleDraftSave()` после изменения поля и `stopDraftAutoSave()` при закрытии формы. Очередь на Promise выполняет записи друг за другом, поэтому старое сохранение не закончится позже нового. Запись всё равно может не удаться: оставьте форму на экране и предложите повтор, а не сообщайте об успехе.

<a id="boundary"></a>
## ⚠️ Граница восстановления {#boundary}

Квота и доступность `localStorage` зависят от браузера. Проверьте восстановление после перезагрузки и после неудачной записи. Отправку формы подтверждает ваш сервер, а для загрузки файла нужны идентификатор, выданный сервером, и свой протокол повтора: по сохранённому проценту прогресса сами байты не продолжатся.
