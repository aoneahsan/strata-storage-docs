---
title: "フォームの下書きを保存する"
topics: [examples, forms]
description: "Strata Storage で小さなフォームの下書きを保存、復元、破棄し、保存のタイミングを調整する。パスワードと支払い情報は、ブラウザーの下書きに入れません。"
---

# フォームの下書きを保存する

ローカルの下書きがあれば、再読み込みの後に短い入力欄の内容を戻せます。フォームの送信や、サーバーへのファイルの保存は行いません。パスワード、支払い情報など、取り扱いに注意が要る入力欄は、ブラウザーの下書きに含めないでください。

- [下書きの操作](#draft)
- [保存を予約する](#schedule)
- [復旧の範囲](#boundary)

<a id="draft"></a>
## 📝 下書きの操作 {#draft}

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

フォームの入力欄を埋める前に `loadDraft()` を呼びます。`null` は、保存した下書きがないという意味です。下書きを保存したとユーザーに伝えるのは、`saveDraft()` を await で待ってからにしてください。

<a id="schedule"></a>
## ⏱️ 保存を予約する {#schedule}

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

入力欄が変わったら `scheduleDraftSave()` を、フォームの画面を閉じるときに `stopDraftAutoSave()` を呼びます。待ち行列の Promise が書き込みを 1 つずつ順に行うので、古い保存が新しい保存より後に終わることはありません。それでも書き込みは失敗することがあります。成功したことにせず、フォームを表示したまま再試行を示してください。

<a id="boundary"></a>
## ⚠️ 復旧の範囲 {#boundary}

`localStorage` の容量の枠と、使えるかどうかは、ブラウザーによって違います。再読み込みの後と、書き込みに失敗した後の復元を試してください。フォームの送信が済んだことを確認するのはサーバーです。ファイルのアップロードには、サーバーが発行するアップロード ID と再試行の取り決めが別に必要です。進み具合の割合を保存しておくだけでは、続きのバイトから再開できません。
