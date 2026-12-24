---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 修复了 Android 构建：使用当前 Android Gradle Plugin 的应用又能配置 strata-storage 了（ISSUE-12）。API 和数据没有变化。"
---

Android：使用当前 AGP 的应用又能配置 strata-storage 了（ISSUE-12）。

<!-- truncate -->

## 修复 {#fixed}

- **Android：使用当前 AGP 的应用无法配置 `:strata-storage`**（ISSUE-12）。`android/build.gradle` 引用了 `getDefaultProguardFile('proguard-android.txt')`，而当前的 Android Gradle Plugin 会在配置阶段拒绝它，因为其中包含 `-dontoptimize`。结果，尽管这个库设置了 `minifyEnabled false`，整个应用的构建还是会失败。现在它像所有官方 Capacitor 插件一样使用 `proguard-android-optimize.txt`。JavaScript 和 API 没有变化。

完整历史：[更新日志](/reference/changelog)。安装：`yarn add strata-storage@3.0.1`。

要在 Android 上设置原生适配器？[Android 指南](/guides/platforms/android)介绍了 Capacitor 插件，以及每个适配器使用哪个存储。
