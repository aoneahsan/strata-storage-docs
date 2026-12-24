---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 在你开启加密、压缩和同步之前，不会把它们的代码放进打包文件，压缩后约 11 kB。API 没有变化。"
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

没有开启[加密](/guides/features/encryption)、[压缩](/guides/features/compression)和[同步](/guides/features/sync)的实例，不再携带它们的代码。

<!-- truncate -->

`Strata` 现在在 `initialize()` 期间才加载这三个管理器，而且只在你的配置开启了相应功能时加载。这部分代码压缩后约 11 kB。在一个使用这个包的应用中，首次加载减少了 3.3 kB（gzip 后）。API 和运行时行为没有变化，三个管理器仍然导出。

2026 年 12 月 24 日根据更新日志撰写。当前版本请看[更新日志](/reference/changelog)。
