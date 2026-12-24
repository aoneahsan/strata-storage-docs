---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 は、任意の Firebase アダプターの名前を StorageType に加えます。{ storage: 'firestore' } と { storage: 'realtime' } が、キャストなしで型チェックを通ります。"
---

バージョン 3.1.4 は、任意の Firebase アダプターの TypeScript での名前を直します。Firestore または Realtime Database のアダプターを登録すれば、型のキャストなしで `{ storage: 'firestore' }` や `{ storage: 'realtime' }` を選べます。

<!-- truncate -->

アダプターは、実行時にはすでに動いていました。このリリースは、その名前を `StorageType` に加え、README のリリースの説明を更新するもので、実行時の動作は変わりません。任意の Firebase アダプターは選ぶ前に登録し、アプリが使う経路を試してください。

更新するには：

```bash
yarn add strata-storage@3.1.4
```

正確なリリースの記録は、[完全な変更履歴](/reference/changelog)をご覧ください。

Firestore と Realtime Database のアダプターを選ぶ前に登録する方法は、[Firebase ガイド](/guides/platforms/firebase)で説明しています。
