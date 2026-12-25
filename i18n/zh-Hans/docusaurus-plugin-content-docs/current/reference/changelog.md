---
title: "Strata Storage 更新日志"
topics: [releases, capacitor]
description: "Strata Storage 的每个版本，按版本号和日期排列：从 5.0（读取失败会抛出错误，不再返回 null）一直到首次发布。"
---

# 更新日志

Strata Storage 的所有重要变更都会记录在这个文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)，本项目遵循[语义化版本](https://semver.org/spec/v2.0.0.html)。

## [5.0.1] - 2026-12-25 {#501---2026-12-25}

### 修复 {#fixed}

- **加密密钥缓存有了上限**。每次加密写入都会使用新的盐，所以每次都会多出一个派生密钥，一直留在内存里，直到页面关闭。现在只保留最新的 100 个。
- `strata-storage/angular` 会导入的 `rxjs`，现已声明为可选的 peer 依赖。
- README 和 AI 指南里的链接会直接打开文档页面，不再经过跳转。

### 变更 {#changed}

- 最大的几个源文件拆成了更小的文件。包的导出内容和行为都没有变化。

### 弃用 {#deprecated}

- **从来不起作用的选项现在有了标注** (ISSUE-33)：`native`、顶层的 `cache`、`performance`、`debug.logOperations`、`debug.logPerformance` 和 `sync.interval`。它们仍能通过类型检查，也仍然不起作用；下一个主版本会移除它们。

## [5.0.0] - 2026-12-24 {#500---2026-12-24}

五项修复，针对的都是数据无法访问或没有加密时 Strata 却悄悄继续运行的情况。其中四项会改变你的代码看到的结果，所以这是一个主版本。

### 不兼容变更 {#breaking}

- **读取失败会抛出错误。** 四个原生存储、`localStorage`、`sessionStorage` 和 Cache API 上的 `get()`，过去在什么都没存和读取失败时都返回 `null`。现在，失败会以新的 `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）拒绝；`null` 表示什么都没存。如果你把 `null` 当作“已退出登录”，以后就不会再因为密钥存储被锁住而让用户退出登录了。
- **`secure` 绝不回退到未加密的存储。** 在设置了 `defaultStorages: ['secure', 'localStorage']` 而没有注册原生适配器时，4.x 会把值写入 `localStorage`。5.0 会抛出错误。设置 `allowInsecureFallback: 'web'` 可以只在浏览器中允许这样做，设为 `true` 则在任何地方都允许。列表中其他没有注册的存储仍会被跳过，并在控制台给出一次警告。
- **现成的 `storage` 移到了 `strata-storage/default`，** `ensureInitialized` 和默认导出也一起移过去。导入 `strata-storage` 不再创建实例。从中取一个小导出，现在 gzip 后只有 0.3 kB，以前是 20.4 kB。调用 `defineStorage()` 的应用仍然带着网页适配器，体积增加 0.9 kB。
- **`strata-storage/capacitor` 会自己导入 `@capacitor/core`。** 它以前在 `window.Capacitor` 上查找插件，而这只有在应用加载了 `@capacitor/core` 之后才有效。在那之前，每个原生存储都会报告自己不可用，而且再也不会恢复。
- **插件的浏览器版本不再提供 `secure`。** 它以前把这些值以明文存在 IndexedDB 中。

### 变更 {#changed-1}

- **Android 加密使用保存在 Android Keystore 中的密钥**（条目用 AES-256-GCM，名称用 HMAC-SHA256），取代 Jetpack 中已弃用的 `EncryptedSharedPreferences`。4.x 写入的值会在第一次被读取时移到新文件；只有新副本写到磁盘之后，旧副本才会删除。Gradle 的弃用提示也没有了。如果你自己的原生代码直接打开旧文件，请改为通过 Strata 读取这些值。
- 原生错误的消息中会写明原因。
- 开发依赖和演示应用都使用当前版本。

### 修复 {#fixed-1}

- 如果一个标签页的 IndexedDB 连接或 Cache 被另一个标签页关闭，它会在下一次调用时重新打开。以前要重新加载页面才能恢复。
- iOS：存储类不再把 Objective-C 无法表示的方法标记为 `@objc`，Swift 编译器会拒绝这种写法。这个版本的 iOS 源代码没有编译过；如果你的构建报错，请提交 issue。
- Android 和 iOS 会报告损坏的 SQLite 行或文件，不再把它当作不存在。

### 弃用 {#deprecated-1}

- **4.x 已经关闭，不再发布新版本。** 请使用 5.x。步骤见[迁移指南](../migration.md#from-4x-to-50)

## [4.0.1] - 2026-12-03 {#401---2026-12-03}

### 变更 {#changed-2}

- 开发依赖和演示应用已更新到当前受支持的版本，包括 Android Gradle Plugin 9.5.3、Gradle 9.9.3、Google Services 4.6.0 和 AndroidX WebKit 1.18.0。
- Android 库的 lint 现在遇到错误就会失败。演示应用的正式构建会压缩资源，AGP lint 报告因此能够完成，不再出现以前的警告。

存储 API、数据格式、Capacitor 9 的 peer 范围和零运行时依赖的约定都没有变化。

## [4.0.0] - 2026-12-01 {#400---2026-12-01}

### 变更 {#changed-3}

- 原生插件面向 Capacitor 9、Android API 26 或更高版本，以及 iOS 16 或更高版本。Capacitor 8 应用可以留在 3.x，但它不再发布新版本。
- Android 会向宿主应用提供 R8 规则。插件构建使用 Android Gradle Plugin 9.4.1，并以 API 37 编译。
- 开发依赖已更新到当前受支持的稳定版本。在 lint 解析器支持 TypeScript 7 之前，TypeScript 保持在 6.0.3。

## [3.1.7] - 2026-11-20 {#317---2026-11-20}

### 文档 {#documentation}

- README 列出了 npm 包、网站、文档和每个已发布的平台。没有代码变更。

## [3.1.6] - 2026-11-17 {#316---2026-11-17}

### 变更 {#changed-4}

- 当 `initialize()` 期间开启了加密、压缩和同步功能时，`Strata` 才加载相应的管理器。不开启它们的应用，初始打包文件中就不会带上这些代码。公开 API 和运行时行为没有变化。

## [3.1.5] - 2026-11-16 {#315---2026-11-16}

维护版本：API 和运行时都没有变化。更新了 README 中的 Node 要求和开发工具链。

## [3.1.4] - 2026-10-31 {#314---2026-10-31}

### 修复 {#fixed-2}

- 集成注册了可选的 Firebase 适配器之后，公开的 TypeScript 选项 `storage` 现在接受它们的名称 `firestore` 和 `realtime`。运行时行为没有变化。
- 包的 README 中的版本摘要和维护流程已与当前流程一致。

## [3.1.3] - 2026-10-31 {#313---2026-10-31}

只有文档：代码、API 和 `dist/` 都没有变化。

### 变更 {#changed-5}

- **README：** 去掉了 CI 徽章（每个版本都在本地构建和验证，没有托管的 CI），“限制”一节写明每次发布前都会运行检查。

## [3.1.2] - 2026-10-30 {#312---2026-10-30}

JavaScript 和 API 没有变化：`dist/` 与 3.1.1 的等效。

### 移除 {#removed}

- **`postinstall` 脚本。** 安装这个包不再在你的项目中运行任何东西；它以前打印的设置步骤（包括 Capacitor 应用需要的 `npx cap sync`）已写在 README 的快速入门中。

### 变更 {#changed-6}

- **命令行工具 `npx strata-storage` 从 `scripts/` 移到了 `bin/`。** 命令没有变化。
- **Android：** 后备的 `compileSdkVersion` 和 `targetSdkVersion`（仅在你的应用没有设置时使用）现在是 36。你的应用自己的值仍然优先。
- **构建和检查：** `tsc` + `tsc-alias` 取代了自定义构建脚本，`yarn gates` 会依次运行类型检查、lint、构建，以及针对已构建 `dist/` 的 Vitest 测试（判断数据归属的规则和 README 的版本行）。

## [3.1.1] - 2026-10-21 {#311---2026-10-21}

### 修复 {#fixed-3}

- **同键的原始导入会保留迁移后的值**（ISSUE-14）。当 `keyPrefix: false` 让指定的原始来源和目标成为同一个物理键时，`importRawSync` 现在会保留刚写入的 Strata 包装记录，不再删除它。不同键的导入仍然只在写入目标成功之后才删除来源。

## [3.1.0] - 2026-09-24 {#310---2026-09-24}

### 新增 {#added}

- **`importRawSync(rawKey, key, options)`**：按确切的物理键指定一个外来的 `localStorage` / `sessionStorage` 条目，把它接管为一个 Strata 键，并删除原来的条目。这是为这个库以外的程序写入的数据（使用 Strata 之前的 zustand store、直接的 `setItem`）准备的迁移途径，自动途径有意从不接管这些数据。原始字符串保持原样；如果 `key` 处已有值，则以它为准，什么都不移动。这个需求是把 ZTools 的 22 个 zustand store 迁到 Strata 时发现的。

### 修复 {#fixed-4}

- **`sessionStorage` 的键没有前缀**（ISSUE-13）。3.0.0 的文档说两种网页存储都写在 `strata:` 之下，但 `SessionStorageAdapter` 的构造函数把前缀默认为 `''`，覆盖了共用的默认值。现在它使用 `DEFAULT_WEB_KEY_PREFIX`；已有的、不带前缀的包装记录会在读取时自行迁移。

## [3.0.1] - 2026-09-24 {#301---2026-09-24}

### 修复 {#fixed-5}

- **Android：使用当前 AGP 的应用无法配置 `:strata-storage`**（ISSUE-12）。`android/build.gradle` 引用了 `getDefaultProguardFile('proguard-android.txt')`，而当前的 Android Gradle Plugin 会在配置阶段拒绝它，因为其中包含 `-dontoptimize`。结果，尽管这个库设置了 `minifyEnabled false`，整个应用的构建还是会失败。现在它像所有官方 Capacitor 插件一样使用 `proguard-android-optimize.txt`。JavaScript 和 API 没有变化。

## [3.0.0] - 2026-09-01 {#300---2026-09-01}

:::danger 不兼容变更：网页适配器的键现在带有前缀
`localStorage` 和 `sessionStorage` 的键都写在 **`strata:`** 之下。现有数据会在读取时自行迁移，所以大多数用户什么都不用做；但**如果这个库之外有程序直接读取物理键，请设置 `keyPrefix: false`**（首屏绘制前运行的主题脚本、读取自身级别的日志程序）。迁移能让数据通过这个库继续可用，但修不了写死键名的读取程序。
:::

### 不兼容变更 {#breaking-1}

- **`localStorage`/`sessionStorage` 默认使用 `strata:` 键前缀**（已导出 `DEFAULT_WEB_KEY_PREFIX`）。2.9.0 让没有前缀的键空间变得*安全*：只有值是 `StorageValue` 包装时，键才算我们的。这个版本让它也变得整洁，从名称就能认出我们的键。`cookies`（已经使用 `strata_`）、`indexedDB`、`cache`、`memory` 和 `url` 不变：它们都不与其他脚本共用键空间。`namespace` 不受影响，组合方式为 `<keyPrefix><namespace>:<key>`。

### 新增 {#added-1}

- **`keyPrefix`**：`false`（或 `''`）恢复 3.0 之前的行为；字符串则设置你自己的前缀。逐个适配器设置的 `adapters.localStorage.prefix` 仍然优先。
- **`migrateLegacyKeys`**（默认 `true`）：读取时接管 3.0 之前没有前缀的条目。

### Migration {#migration}

在 `strata:<key>` 找不到时，会回退到不带前缀的 `<key>`；如果值是我们的，就把它移到前缀之下并返回。它有三个特性，每个都在浏览器中验证过：

- **逐个键、在读取时进行，绝不一次性全部移动。** 全部移动会接管同源所有没有前缀的包装记录，包括关闭了前缀的实例，或仍在使用 2.x 的相邻应用的键。
- **绝不接管不属于我们的值。** Microsoft Clarity 的 `_cltk` 这类第三方键会原封不动地留在原处。
- **绝不覆盖。** 带前缀的键已有值时以它为准，旧条目保持不变。

两个应用共用一个源，其中一个仍在使用 2.x：在已升级的那个上设置 `migrateLegacyKeys: false`，更好的做法是给每个应用一个 `namespace`，它们在这个版本之前就已经在冲突了。

### 修复 {#fixed-6}

- **活动的计时器不再让 Node 进程一直运行。** 创建了实例却从不调用 `close()` 的短脚本以前不会退出：实测会一直挂起，直到 120s 时被终止，现在会立即退出。

## [2.9.0] - 2026-09-01 {#290---2026-09-01}

**解决了用户报告的全部问题。** 没有 API 变更，也没有数据迁移：每个键都留在原处。

### 修复 {#fixed-7}

- **网页适配器不再把其他应用的键当作自己的。** `localStorage`、`sessionStorage` 和 cookies 由同源的所有脚本共用，而默认键前缀是空的，所以按名称判断会匹配那里的每一个键。适配器现在按**形状**识别自己的数据：只有当存储的值是 `StorageValue` 包装时，键才是它的。这终结了接连不断的 `Failed to get key … is not valid JSON` 错误（通常由 Microsoft Clarity 的 `_cltk` 触发），让 `keys()` 只返回这个库写入的键，并堵住了两条会丢数据的途径：TTL 清理会删除 JSON 中带有已过期 `expires` 的外来键，以及不带过滤的 `clear()` 会清空整个源。见[故障排查](./troubleshooting.md)和[配置 ▸ 键的归属](../configuration.md#key-ownership)。
- **不限范围的 `subscribe()` 不再抛出错误。** 它会作用于所有已注册的适配器，而 `indexedDB` 会抛出 `NotSupportedError`，常常让应用无法启动。现在会跳过无法观察的存储。见 [`subscribe()`](../api/core/strata.md#subscribe)。
- **逐个适配器的配置会传到适配器。** `defineStorage({ adapters: { localStorage: { prefix: 'app:' } } })` 在同步途径上曾经悄悄地不起作用，而这条途径在 `initialize()` 完成之前就能使用。现在配置会在注册时同步应用。
- **`defaultStorages` 也保护同步途径**：当 `localStorage` 不可用时，`setSync` 现在会转到列表中的下一个存储，不再抛出错误。
- **`clear({ expiredOnly: true })` 在 `localStorage`、`sessionStorage` 和 cookies 上从来不起作用**，而 **`cleanupExpired()` 明明做了清理却报告 `0`**。两者都已更正。
- **现在导出了 `setLogLevel` / `getLogLevel`。** 它们有文档却无法使用；而现在它们很重要，因为跳过的外来键会以 `debug` 级别报告。
- **文档更正。** `localStorage` 适配器页面说 `prefix` 默认为 `'strata_'`，实际默认为 `''`。Capacitor `preferences` 页面写了一个并不存在的 `prefix` 选项。

### 变更 {#changed-7}

- `adapters: { <name>: false }` 现在会跳过**注册**，而不只是初始化。请注意，`defaultStorages` *不是*注册列表：它决定默认适配器，而涉及多个适配器的操作会覆盖所有已注册的适配器。

### 3.0.0 的计划 {#coming-in-300}

在这个版本的形状检查之上，为网页适配器加上真正的默认键前缀，读取时迁移，并为不能更改物理键名的用户提供关闭方式。

## [2.8.5] - 2026-07-25 {#285---2026-07-25}

整理了 README、打包和元数据。概览表中的版本行发布时不再过时，`CHANGELOG.md` 已包含在包中，新增了 `funding` 和规范的 `repository.url`，`homepage` 指向这个文档网站。`dist/package.json` 精简为只有两个字段的模块标记，这样从 `dist/` 发布时就不会发出错误的文件树。2.8.2 到 2.8.5 之间没有运行时代码变更。

:::caution 2.8.2 是一个有问题的版本
`2.8.2` 是从过时的文件树发布的：附带的文档漏掉了必需的 `npx cap sync` 原生设置步骤。它在 npm 上已标记为弃用。请使用 2.8.3 或更高版本。
:::

## [2.8.1] - 2026-06-30 {#281---2026-06-30}

文档和元数据版本：**没有运行时代码变更，没有 API 变更**。缺陷报告现在提交到 [GitHub Issues](https://github.com/aoneahsan/strata-storage/issues)；AI 集成指南写明了 `npx cap sync` 原生步骤、`registerCapacitorAdapters()` 辅助函数，以及子路径类型所需的 TypeScript 设置 `moduleResolution: "bundler" | "nodenext"`。完整列表见根目录的 `CHANGELOG.md`。

## [2.8.0] - 2026-06-27 {#280---2026-06-27}

**许可证变更：Apache-2.0 → MIT。** 条款更宽松，你的代码不需要任何改动；唯一的条件是保留版权和许可声明。2.7.1 及更早的版本仍按 Apache-2.0 提供；2.8.0 及以后的版本采用 MIT。

## [2.7.0] - 2026-06-24 {#270---2026-06-24}

一个由审查推动的版本，注重正确和如实。除了无用的配置，没有删除任何公开 API；重点是让文档所写的行为与代码一致。逐项列表见根目录的 `CHANGELOG.md`。

### 修复 {#fixed-8}
- 组合使用 `compress` + `encrypt` 时，现在能正确写入并读回。
- `clear({ olderThan })`、键和值的校验，以及 `close()` 的状态重置，都与文档一致。
- `import()`/`snapshot()` 会保留元数据；自动备份不再把自己嵌套进去。
- `QueryOptions`（`limit`/`skip`/`sort`/`select`）现在生效，`query()` 会解码结果；多适配器 TTL 清理和按 namespace 隔离键都能工作。
- 加密可以在 Node/SSR 环境中使用。

### 变更 {#changed-8}
- 默认的存储顺序现在以持久存储优先。
- **压缩只支持 `lz` 算法**：`gzip` 从未实现过，选项类型现在是 `algorithm?: 'lz'`。

### 移除 {#removed-1}
- 无用的 `strategy` 配置和没有使用的 `StorageStrategy` 类型（清理类型）。

## [2.6.1] - 2026-05-29 {#261---2026-05-29}

### 变更 {#changed-9}
- 文档修订版本：更新了 README 和 AI 集成指南，覆盖 2.6.0 的原生功能对齐。
- 只有开发依赖的修订更新；与 2.6.0 相比，运行时和 API 行为没有变化。

## [2.6.0] - 2026-05-27 {#260---2026-05-27}

### 新增 {#added-2}
- **多个 SQLite 存储**：`database` 和 `table` 选项现在在 iOS 和 Android 上生效，多个独立的 SQLite 存储（不同的数据库文件和/或数据表）不再合并到同一张物理表中。请使用不同的 `defineStorage` 实例（或不同的 `database`/`table` 配置）来隔离存储。
- **原生文件系统后端**：`FilesystemAdapter` 现在可以在 iOS 和 Android 上使用（以前在任何平台上都不可用）。每个键一个文件，放在应用的 documents/files 目录下（`strata_storage/`），以 JSON 保存完整的值包装，并采用原子写入；`isAvailable()` 现在返回 `true`。
- **`size(true)`**：原生 SQLite 和文件系统后端现在返回 `{ keys, values, metadata }` 字节明细（以前会忽略这个标志，只返回 `{ total, count }`）。

### 修复 {#fixed-9}
- **SQLite 的写入并读回**：原生 `get` 现在返回完整的 `StorageValue` 包装（`{ value, created, updated, expires, tags, metadata }`），而不是原始 blob，所以 TTL、标签和元数据在 iOS 和 Android 上写入后都能读回。损坏的或旧格式的行会当作不存在，而不会抛出错误。
- **文件系统的键与临时文件冲突**：正在写入的临时文件现在放在保留的子目录中，所以名称像临时文件的键（例如 `"backup.tmp"`）不会再被 `keys()`/`size()` 跳过，也不会被 `clear()` 误删。
- **`size().total` 保持一致**：原生后端现在把键的字节数计入 `total`，与网页适配器的约定一致。
- **iOS SQLite 绑定安全**：文本和 blob 绑定使用 `SQLITE_TRANSIENT`，消除了临时 Swift 缓冲区潜在的释放后使用问题。

### 变更 {#changed-10}
- **`androidx.security:security-crypto`** 从 `1.1.0-alpha06` 升级到 `1.1.0`（稳定版）。`EncryptedSharedPreferences` / `MasterKey` API 没有变化。
- 原生 SQLite 数据库文件现在由 `database` 选项决定（默认 `strata_storage` → `strata_storage.db`）；数据表标识符限定为 `[A-Za-z0-9_]`。存储的值仍然是绑定参数。
- 网站的工具迁移到了 Yarn 4（Corepack）。

### 说明 {#notes}
- 这个版本的 iOS/Android 原生变更代码已经完成并经过审查，但需要在设备上验证，请按 `docs/guides/platforms/device-verification.md` 操作。网页/浏览器功能由质量检查验证（类型检查 + 构建 + lint）；项目不附带自动化测试运行器。

## [2.5.0] - 2026-05-26 {#250---2026-05-26}

### 新增 {#added-3}
- **不依赖框架、不需要 provider**：`defineStorage()` 返回一个可以直接使用的实例，创建一次，到处可用，不需要 Provider 或依赖注入（类似 Zustand）。`createStrataHooks(instance)`（React）、`createStrataComposables(instance)`（Vue）和 `provideStrata(instance)`（Angular）绑定到已创建的实例；Provider/Plugin/Service API 仍然可选。
- **同步 API**：`getSync`/`setSync`/`removeSync`/`hasSync`/`keysSync`/ `clearSync`，用于支持同步的适配器（memory、localStorage、sessionStorage、cookies、url）。只支持异步的后端（indexedDB、cache、原生）会抛出明确的错误；带 encrypt/compress 的同步写入也会抛出错误（它们是异步的）。
- **URL 状态适配器**（`URLAdapter`）：把状态保存在查询字符串（默认）或 hash 片段中，并支持 `popstate`/`hashchange` 变更事件。
- **灾难恢复**（全部需要主动开启）：能检测损坏的 FNV-1a 完整性校验和、写入后读回核对的持久写入、镜像到备份适配器并在读取时修复，以及 `snapshot()`/`restore()` 和定时的 `autoBackup`。
- 导出了完整性辅助函数（`computeChecksum`/`verifyChecksum`）和错误类（例如 `IntegrityError`），可用于 `instanceof` 判断。

### 修复 {#fixed-10}
- **React/Vue/Angular 入口现在真正构建并发布了**：`strata-storage/react|vue|angular` 以前指向从未编译进 `dist/` 的文件，所以每次导入框架绑定都会失败。
- 涉及多个适配器的操作（没有明确指定 `storage` 的 `keys`/`clear`/`size`/`subscribe`）现在覆盖所有已注册的适配器，不再只是默认的那个。
- 跨标签页同步现在会把收到的变更应用到本地的 memory/IndexedDB/cache 适配器（以前会发送广播，却从不应用）。
- AES-CBC 现在使用正确的 16 字节 IV。
- 安全：在深度合并、导入和恢复中防止原型污染，限制正则表达式以防 ReDoS，cookie 默认使用 `SameSite=Lax` 并自动加上 `Secure`。
- iOS 原生插件现在会向 Capacitor 注册（以前没有注册，无法工作）；补上了 iOS 和 Android 缺少的原生方法；收紧了 Keychain 的可访问性设置。

### 变更 {#changed-11}
- 所有诊断输出现在都通过按级别过滤的内部日志程序（默认 `warn`）；库默认不再向使用者的控制台写内容。可用 `new Strata({ debug: { enabled: true } })` 开启。
- 依赖已更新到最新稳定版（包括 TypeScript 6 和 ESLint 10）。默认实例在用到时才初始化，所以导入这个包不会执行任何 I/O。目前的质量检查是类型检查、构建、lint 和 CI；项目不再附带自动化测试运行器。

## [2.4.1] - 2024-12-26 {#241---2024-12-26}

### 新增 {#added-4}
- React、Vue 和 Angular 的框架集成导出
- 根目录下完整的 README.md
- 完整的参考文档（更新日志、故障排查、常见问题）
- 补上缺少的 API 功能文档
- CLAUDE.md 中的 SVG 资源规则

### 修复 {#fixed-11}
- package.json 的导出现在包含框架集成
- Node.js 版本要求与文档一致（18.0.0+）
- 文档中的失效链接

### 变更 {#changed-12}
- 更新了文档结构，更容易浏览
- 改进了安装说明

## [2.4.0] - 2024-12-20 {#240---2024-12-20}

### 新增 {#added-5}
- Firebase 适配器集成
- 改进的 TypeScript 类型
- Capacitor 插件结构

### 变更 {#changed-13}
- 改进了所有适配器的错误处理
- 优化了 IndexedDB 性能

### 修复 {#fixed-12}
- Safari 中的跨标签页同步问题
- TTL 过期的边界情况

## [2.3.0] - 2024-12-15 {#230---2024-12-15}

### 新增 {#added-6}
- 支持按标签过滤的高级查询引擎
- 数据迁移工具
- 可配置的压缩阈值
- 支持自定义序列化

### 变更 {#changed-14}
- 提升了加密性能
- 改进了大型数据集的内存管理

### 修复 {#fixed-13}
- 订阅系统的内存泄漏
- TTL 清理的边界情况

## [2.2.0] - 2024-12-10 {#220---2024-12-10}

### 新增 {#added-7}
- 跨标签页同步功能
- 在现代浏览器中支持 BroadcastChannel
- 在旧浏览器中回退到 storage 事件

### 变更 {#changed-15}
- 改进的订阅 API
- 改进了事件处理

### 修复 {#fixed-14}
- 并发操作中的竞态条件
- 隐私浏览中的存储配额检测

## [2.1.0] - 2024-12-05 {#210---2024-12-05}

### 新增 {#added-8}
- 支持使用 LZ-string 算法压缩
- 可配置压缩阈值
- 自动压缩大型对象

### 变更 {#changed-16}
- 优化了序列化和反序列化
- 提升了类型安全

### 修复 {#fixed-15}
- null/undefined 值的问题
- 循环引用的处理

## [2.0.0] - 2024-12-01 {#200---2024-12-01}

### 新增 {#added-9}
- 完全重写，零依赖
- 通过 Capacitor 支持原生移动平台
- 使用 Web Crypto API 加密
- 支持 TTL（存活时间）
- 多存储适配器系统

### 变更 {#changed-17}
- **不兼容**：重新设计 API，更加一致
- **不兼容**：移除对 @capacitor/preferences 的依赖
- **不兼容**：更改了配置结构

### 移除 {#removed-2}
- 所有外部运行时依赖

### 迁移指南 {#migration-guide}
从 v1.x 迁移到 v2.x 的详细说明见 [MIGRATION.md](../migration.md)。

## [1.5.0] - 2024-11-15 {#150---2024-11-15}

### 新增 {#added-10}
- Cookie 存储适配器
- Cache API 适配器
- 用于 Capacitor 的 FileSystem 适配器

### 修复 {#fixed-16}
- IndexedDB 事务处理
- Safari 隐私浏览检测

## [1.4.0] - 2024-11-01 {#140---2024-11-01}

### 新增 {#added-11}
- 用于移动平台的 SQLite 适配器
- 使用 Keychain（iOS）和 EncryptedSharedPreferences（Android）的安全存储
- 支持批量操作

### 变更 {#changed-18}
- 改进了错误消息
- 更好的 TypeScript 类型

## [1.3.0] - 2024-10-15 {#130---2024-10-15}

### 新增 {#added-12}
- React hooks 集成
- Vue 组合式函数
- Angular 服务

### 修复 {#fixed-17}
- Memory 适配器的数据持久化问题
- localStorage 回退的边界情况

## [1.2.0] - 2024-10-01 {#120---2024-10-01}

### 新增 {#added-13}
- 基于 Promise API 的 IndexedDB 适配器
- 自动回退顺序
- 存储可用性检测

### 变更 {#changed-19}
- 改进了平台检测
- 改进了错误处理

## [1.1.0] - 2024-09-15 {#110---2024-09-15}

### 新增 {#added-14}
- SessionStorage 适配器
- 内存存储适配器
- 配置校验

### 修复 {#fixed-18}
- 处理 localStorage 超出配额的情况
- 类型序列化的边界情况

## [1.0.0] - 2024-09-01 {#100---2024-09-01}

### 新增 {#added-15}
- 首次发布
- 基本的 localStorage 适配器
- 支持 TypeScript
- 核心 Strata 类
- 简单的 get/set/remove/clear 操作

## 版本编号 {#version-numbering}

- **主版本**（X.0.0）：不兼容变更、API 变更
- **次版本**（0.X.0）：新功能，向后兼容
- **修订版本**（0.0.X）：缺陷修复，向后兼容

## 支持政策 {#support-policy}

只有当前的主版本 5.x 会继续发布：功能、修复和依赖更新。更早的主版本都已关闭。如果你还在使用它们，请按[迁移指南](../migration.md)升级。

## 报告问题 {#reporting-issues}

发现了缺陷，或者想要新功能？请[联系我们](https://stratastorage.aoneahsan.com/contact)。

## 链接 {#links}

- [网站](https://stratastorage.aoneahsan.com)
- [npm 包](https://www.npmjs.com/package/strata-storage)
- [文档](https://stratastorage-docs.aoneahsan.com)
