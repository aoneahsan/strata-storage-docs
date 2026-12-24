---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 新增 importRawSync，把一个外来的 localStorage 或 sessionStorage 条目转成 Strata 自己的格式，并包含该版本的修复。"
---

importRawSync 可以接管一个外来的 localStorage 或 sessionStorage 条目；sessionStorage 的键重新有了前缀（ISSUE-13）。

<!-- truncate -->

## 新增 {#added}

- **`importRawSync(rawKey, key, options)`**：按确切的物理键指定一个外来的 `localStorage` / `sessionStorage` 条目，把它接管为一个 Strata 键，并删除原来的条目。这是为这个库以外的程序写入的数据（使用 Strata 之前的 zustand store、直接的 `setItem`）准备的迁移途径，自动途径有意从不接管这些数据。原始字符串保持原样；如果 `key` 处已有值，则以它为准，什么都不移动。这个需求是把 ZTools 的 22 个 zustand store 迁到 Strata 时发现的。

## 修复 {#fixed}

- **`sessionStorage` 的键没有前缀**（ISSUE-13）。3.0.0 的文档说两种网页存储都写在 `strata:` 之下，但 `SessionStorageAdapter` 的构造函数把前缀默认为 `''`，覆盖了共用的默认值。现在它使用 `DEFAULT_WEB_KEY_PREFIX`；已有的、不带前缀的包装记录会在读取时自行迁移。

完整历史：[更新日志](/reference/changelog)。安装：`yarn add strata-storage@3.1.0`。

[`importRawSync()` 参考](/api/core/strata#importrawsync)写明了签名、返回值，以及返回 `null` 的情况。
