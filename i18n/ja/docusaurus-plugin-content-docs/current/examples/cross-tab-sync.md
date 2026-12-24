---
description: "Strata Storage の変更イベントで、テーマの表示をブラウザーのタブ間でそろえる方法。通知があっても、書き込みはアトミックにならず、ログインのセッションも同期されません。"
---

# タブ間の変更のサンプル

Strata は、対応する共有のアダプターで起きた変更を、ブラウザーの別のタブに知らせることができます。通知は画面の更新に役立ちますが、同時に起きた 2 つの書き込みをアトミックにしたり、認証済みのセッションを同期したりはしません。

## テーマの表示を最新に保つ {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

別のタブからイベントを受け取ったタブは、値を読み直します。イベントそのものは、残る記録ではありません。対象のブラウザーで、実際に 2 つのタブを開き、再読み込みも含めて試してください。

## 認証との境界 {#authentication-boundary}

認証情報とセッションの有効性は、サーバーまたは ID プロバイダーで管理してください。認証トークンを `localStorage` に置いたり、Strata で配信したりしないでください。サーバーが管理するセッションがすでにあるなら、秘密を含まない合図を送り、ほかのタブでサーバーに確認し直せます。

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

この合図でタブがログインしたり、ログアウトしたりすることはありません。セッションの状態を決めるのは、サーバーの応答だけです。

## 制限 {#limits}

- メモリは 1 つのページやプロセスの中に限られるので、タブ間の伝達には使えません。
- 購読は、持ち主がなくなるときに必ず片付けてください。
- 複数のタブが 1 つの値を変えると、競合は起こりえます。順序や一意性が大切なら、サーバー側の処理か、別の調整の仕組みを使ってください。
- `StorageOptions` に、呼び出しごとの `syncEnabled` の切り替えはありません。同期はインスタンスで設定し、アダプターは意図して選んでください。

設定できる項目は[同期のリファレンス](../api/features/sync.md)をご覧ください。
