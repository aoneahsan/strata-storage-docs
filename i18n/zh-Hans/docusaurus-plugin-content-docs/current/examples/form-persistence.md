---
title: "保存表单草稿"
topics: [examples, forms]
description: "用 Strata Storage 保存、恢复和放弃小型表单草稿，安排保存时机，并且不要把密码和付款信息放进浏览器的草稿存储。"
---

# 保存表单草稿

本地草稿可以在重新加载后恢复少量文本字段。它不会提交表单，也不会把文件保存到服务器。请不要把密码、付款信息和其他敏感字段放进浏览器的草稿存储。

- [草稿操作](#draft)
- [安排保存](#schedule)
- [恢复边界](#boundary)

<a id="draft"></a>
## 📝 草稿操作 {#draft}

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

填充表单字段之前，请先调用 `loadDraft()`。`null` 表示没有已保存的草稿。等待 `saveDraft()` 完成之后，再告诉用户草稿已保存。

<a id="schedule"></a>
## ⏱️ 安排保存 {#schedule}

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

字段变化后调用 `scheduleDraftSave()`，表单视图关闭时调用 `stopDraftAutoSave()`。排队的 Promise 让写入依次进行，所以较早的保存不会在较晚的之后才完成。写入仍可能失败；请让表单保持可见并显示重试，不要宣称已经成功。

<a id="boundary"></a>
## ⚠️ 恢复边界 {#boundary}

`localStorage` 的配额和可用性随浏览器而不同。请测试重新加载后以及写入失败后的恢复。表单是否提交成功由你的服务器确认；文件上传需要由服务器发放的上传 ID 和重试协议，仅凭存储的进度百分比无法续传字节。
