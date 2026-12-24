---
slug: strata-storage-3-1-1
title: "Strata Storage 3.1.1"
date: 2026-10-21
description: "Strata Storage 3.1.1 修复了同键原始导入：把一个条目导入到它自己的键下时，会保留迁移后的值，不再丢失（ISSUE-14）。"
---

同键的原始导入会保留迁移后的值（ISSUE-14）。

<!-- truncate -->

## 修复 {#fixed}

- **同键的原始导入会保留迁移后的值**（ISSUE-14）。当 `keyPrefix: false` 让指定的原始来源和目标成为同一个物理键时，`importRawSync` 现在会保留刚写入的 Strata 包装记录，不再删除它。不同键的导入仍然只在写入目标成功之后才删除来源。

完整历史：[更新日志](/reference/changelog)。安装：`yarn add strata-storage@3.1.1`。

[`importRawSync()` 参考](/api/core/strata#importrawsync)说明了原始导入的工作方式，包括这个版本修复的同键情况。
