---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 没有 API 变化：安装脚本已去掉，命令行工具移到 bin/，Android SDK 的后备值改为 36。这里说明对你有什么影响。"
---

没有 API 变化：安装脚本已去掉，命令行工具移到 bin/，Android SDK 的后备值是 36。

<!-- truncate -->

JavaScript 和 API 没有变化：`dist/` 与 3.1.1 的等效。

## 移除 {#removed}

- **`postinstall` 脚本。** 安装这个包不再在你的项目中运行任何东西；它以前打印的设置步骤（包括 Capacitor 应用需要的 `npx cap sync`）已写在 README 的快速入门中。

## 变更 {#changed}

- **命令行工具 `npx strata-storage` 从 `scripts/` 移到了 `bin/`。** 命令没有变化。
- **Android：** 后备的 `compileSdkVersion` 和 `targetSdkVersion`（仅在你的应用没有设置时使用）现在是 36。你的应用自己的值仍然优先。
- **构建和检查：** `tsc` + `tsc-alias` 取代了自定义构建脚本，`yarn gates` 会依次运行类型检查、lint、构建，以及针对已构建 `dist/` 的 Vitest 测试（判断数据归属的规则和 README 的版本行）。

完整历史：[更新日志](/reference/changelog)。安装：`yarn add strata-storage@3.1.2`。

[安装页面](/installation)写明了这个包和可选的 Capacitor 适配器目前的安装步骤。
