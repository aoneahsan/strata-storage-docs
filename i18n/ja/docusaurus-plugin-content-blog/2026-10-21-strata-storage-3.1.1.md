---
slug: strata-storage-3-1-1
title: "Strata Storage 3.1.1"
date: 2026-10-21
description: "Strata Storage 3.1.1 は、同じキーへの生データの取り込みを直します。項目を元と同じキーに取り込んでも、移した値が失われず、残るようになりました（ISSUE-14）。"
---

同じキーへの生データの取り込みで、移した値が残ります（ISSUE-14）。

<!-- truncate -->

## 修正 {#fixed}

- **同じキーへの生データの取り込みで、移した値が保たれます**（ISSUE-14）。`keyPrefix: false` のために、指定した生の元と移す先が同じ物理的なキーになるとき、`importRawSync` は、新しく書いた Strata のラッパーを削除せずに残すようになりました。キーが違う場合は、これまでどおり、移す先への書き込みが成功した後にだけ元を削除します。

これまでの変更は[変更履歴](/reference/changelog)に、インストールは `yarn add strata-storage@3.1.1` で。

生データの取り込みの仕組みは、このリリースで直した同じキーの場合も含めて、[`importRawSync()` のリファレンス](/api/core/strata#importrawsync)で説明しています。
