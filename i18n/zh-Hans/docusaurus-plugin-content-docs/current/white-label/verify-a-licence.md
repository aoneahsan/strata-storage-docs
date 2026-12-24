---
title: "验证 Strata Storage 白标许可证"
sidebar_label: "验证许可证"
sidebar_position: 5
topics: [white-label, licensing, verification]
last_update:
  date: 2026-11-14
description: "通过密钥、提供许可证文件的文档域名，或在获得许可的文档网站上，验证 Strata Storage 白标许可证。每次验证都由我们的许可服务执行。"
---

# 验证许可证

任何人都可以在[验证页面](https://stratastorage.aoneahsan.com/verify-license)上验证许可证。验证由我们的许可服务执行。

## 通过密钥 {#by-key}

粘贴密钥。它以 `STRATASTORAGE-WL-` 开头，写在买方的许可证邮件和证书上。结果会显示客户、域名、状态，以及可获得新版本的截止日期。

## 通过域名 {#by-domain}

输入这个包的文档网站域名。获得许可的文档网站会提供这个文件：

```text
/.well-known/stratastorage-white-label-license.json
```

验证程序会读取该文件，确认其中的密钥属于该域名。

## 在获得许可的文档网站上 {#on-a-licensed-docs-site}

为许可证制作的文档构建带有它的密钥。如果在许可证不涵盖的域名上打开，或许可证已被撤销，页面会显示许可证无效的提示，并附上验证页面的链接。如果验证时连不上我们的服务，文档会照常打开。
