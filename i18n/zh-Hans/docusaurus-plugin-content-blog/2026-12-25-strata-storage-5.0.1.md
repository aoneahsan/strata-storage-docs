---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "加密写入不再把每个派生密钥都留在内存里；六个从来不起作用的选项已标记为弃用。"
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.1 改了什么？ {#what-changed-in-strata-storage-501}

加密密钥缓存有了上限。[每次加密写入](/guides/features/encryption/)都会使用新的盐，所以每次都会多出一个派生密钥，一直留在内存里，直到页面关闭。现在只保留最新的 100 个。

<!-- truncate -->

[从来不起作用的选项](/configuration/)现在有了标注：`native`、顶层的 `cache`、`performance`、`debug.logOperations`、`debug.logPerformance` 和 `sync.interval`。它们仍能通过类型检查，也仍然不起作用；下一个主版本会移除它们。

`strata-storage/angular` 会导入的 `rxjs`，现已声明为可选的 peer 依赖。最大的几个源文件拆成了更小的文件。包的导出内容和行为都没有变化。

升级 Capacitor 9 应用：

```bash
yarn add strata-storage@5.0.1
```

版本记录请看[完整的更新日志](https://stratastorage-docs.aoneahsan.com/reference/changelog/)。
