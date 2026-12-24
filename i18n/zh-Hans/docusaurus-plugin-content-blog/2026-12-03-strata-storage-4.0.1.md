---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 为 Capacitor 9 应用更新了开发工具链和 Android 演示应用的工具链，存储 API 和数据格式保持不变。"
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 4.0.1 改了什么？ {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 为 Capacitor 9 应用更新了开发工具链和 Android 演示应用的工具链，存储 API 和数据格式保持不变。Android Gradle Plugin 升到 9.5.3，Gradle 升到 9.9.3，Google Services 升到 4.6.0，AndroidX WebKit 升到 1.18.0。

<!-- truncate -->

Android 库的构建现在遇到 lint 错误就会失败。演示应用的正式构建会压缩资源，让 lint 报告能够完成。运行时依赖仍然为零。Capacitor 9 的 peer 范围不变。如果你的应用使用 Capacitor 8，可以留在 3.x，但它不再发布新版本。

升级 Capacitor 9 应用：

```bash
yarn add strata-storage@4.0.1
```

版本记录请看[完整的更新日志](https://stratastorage-docs.aoneahsan.com/reference/changelog/)。

Capacitor 9 本身的设置，请先看 [Capacitor 指南](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/)，再做[真机验证](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/)。
