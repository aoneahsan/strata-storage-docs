---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 把可选的 Firebase 适配器名称加入 StorageType，{ storage: 'firestore' } 和 { storage: 'realtime' } 不用类型断言就能通过检查。"
---

3.1.4 版修正了可选 Firebase 适配器的 TypeScript 名称。注册 Firestore 或 Realtime Database 适配器之后，不用类型断言就可以选择 `{ storage: 'firestore' }` 或 `{ storage: 'realtime' }`。

<!-- truncate -->

这两个适配器在运行时本来就能工作。这个版本把它们的名称加入 `StorageType`，并更新了 README 中的发布说明；运行时行为没有变化。选择可选的 Firebase 适配器之前请先注册它，并测试你的应用实际使用的路径。

升级命令：

```bash
yarn add strata-storage@3.1.4
```

确切的版本记录请看[完整的更新日志](/reference/changelog)。

[Firebase 指南](/guides/platforms/firebase)说明了怎样在选择 Firestore 和 Realtime Database 适配器之前注册它们。
