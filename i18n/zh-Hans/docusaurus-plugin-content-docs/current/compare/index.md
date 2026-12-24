---
title: "迁移到 Strata Storage"
sidebar_label: "概览"
description: "一步一步迁移到 Strata Storage 的指南：从 localForage、Dexie.js、@capacitor/preferences 和另外九个存储库迁移，附带标明日期的事实。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 迁移到 Strata Storage

下面每篇指南都把一个库的调用对应到 `storage.set()` 等方法，说明怎样复制你已有的数据，也说明什么时候根本不该迁移。对于范围更窄的任务，其中有几个库是更好的选择。

它们都按同样的顺序进行：把 Strata 装在旧库旁边，用一个标志控制只复制一次，读回真实的键，然后在以后的版本中移除旧库，这样回滚时仍能找到数据。

| 库 | 它是什么 | 上次核实 |
|---|---|---|
| [localForage](./localforage.md) | 浏览器用的异步键值存储，写入 IndexedDB 或 WebSQL，并回退到 localStorage，API 形式与 localStorage 相似。 | 2026 年 12 月 24 日 |
| [idb-keyval](./idb-keyval.md) | 建立在 IndexedDB 之上、基于 Promise 的极小键值存储，提供 get、set、del 和几个批量辅助函数。 | 2026 年 12 月 24 日 |
| [Dexie.js](./dexie.md) | IndexedDB 的包装库，提供模式、查询和批量操作，另有名为 Dexie Cloud 的可选付费同步服务。 | 2026 年 12 月 24 日 |
| [store2](./store2.md) | localStorage 和 sessionStorage 的小型包装，增加了 JSON 处理、namespace 和随页面存在的存储区。 | 2026 年 12 月 24 日 |
| [@capacitor/preferences](./capacitor-preferences.md) | Capacitor 官方插件，提供小型字符串键值存储：iOS 上使用 UserDefaults，Android 上使用 SharedPreferences，网页上使用 localStorage。 | 2026 年 12 月 24 日 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | 社区维护的 Capacitor 插件，把字符串机密存进 iOS Keychain 和由 Android Keystore 支持的 SharedPreferences。 | 2026 年 12 月 24 日 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | Capacitor 9 插件，提供安全的键值存储：iOS 上使用 Keychain（可选 iCloud Keychain 同步），Android 上使用以 Android KeyStore 密钥做 AES-GCM 加密的应用文件。 | 2026 年 12 月 24 日 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | 社区维护的 Capacitor 插件，用于原生和 Electron 的 SQLite 数据库，原生端支持 SQLCipher 加密，网页端通过 jeep-sqlite 实现。 | 2026 年 12 月 24 日 |
| [@ionic/storage](./ionic-storage.md) | Ionic 建立在 localForage 之上的键值存储工具：自带 IndexedDB 和 localStorage，SQLite 需要额外的驱动，加密需要 Ionic Secure Storage。 | 2026 年 12 月 24 日 |
| [idb](./idb.md) | 对应 IndexedDB API 的小型库，加入了 Promise 和易用性改进，用于现代浏览器。 | 2026 年 12 月 24 日 |
| [unstorage](./unstorage.md) | UnJS 的通用键值层，可以挂载不同的驱动：内存、文件系统、浏览器存储、Capacitor Preferences、数据库和云对象存储。 | 2026 年 12 月 24 日 |
| [js-cookie](./js-cookie.md) | 小型的客户端 JavaScript API，用于读取、写入和删除 cookie 及其属性。 | 2026 年 12 月 24 日 |

每篇指南中的事实都来自该库自己的页面和 npm 登记信息，每项旁边都有来源和日期。主网站上的[对比页面](https://stratastorage.aoneahsan.com/compare)把同样的事实并排列出。
