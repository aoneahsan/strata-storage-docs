---
description: "Strata Storage で JSON データをキャッシュし、古い項目を TTL に任せて消す：読み取り時に埋めるキャッシュ、キーのグループの無効化、効果の測定。"
---

# キャッシュ管理のサンプル

キャッシュが役に立つのは、外れたときに取り直せる場合だけです。ここのサンプルは、JSON データをブラウザーのアダプターにキャッシュし、古い項目を TTL に消させます。Strata の Cache アダプターが保存するのは、JSON にできるキーと値のデータです。ブラウザーの `Request`/`Response` のキャッシュではありません。

## 読み取り時に埋めるキャッシュ {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

エンドポイントとレスポンスの形は、アプリ側のものです。サーバーのレスポンスは、信用する前に検証し、ネットワークの読み取りやローカルの書き込みに失敗したらエラーを表示してください。キャッシュしたプロフィールは、TTL が切れるまで古いままのことがあります。データに合った TTL を選んでください。

## キーのグループを無効にする {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` は `prefix`、`pattern`、`olderThan` などの絞り込みを受け付けます。コールバックの `filter` は受け付けません。先にキーを確かめるには、`storage.keys(/^profile:/, { storage: 'indexedDB' })` を使ってください。

## キャッシュを測る {#measure-your-cache}

`query()` の結果に入っているのは `{ key, value }` で、TTL のメタデータはありません。期限切れの項目がいくつあるかは分かりません。その数字が必要なら、アプリで当たりと外れを記録してください。バイト数の目安には、`storage.size(true)` がアダプターごとの合計を報告します。決まった容量や遅延を当てにせず、実際に配るアダプターと実行環境で出力を確かめてください。

Service Worker で HTTP の `Response` オブジェクトをキャッシュしたいなら、ブラウザーの Cache API を直接使ってください。Strata の Cache アダプターは今のところ `window` が必要で、Service Worker の中では動きません。
