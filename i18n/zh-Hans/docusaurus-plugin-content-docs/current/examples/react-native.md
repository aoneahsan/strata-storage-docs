---
title: "对 React Native 的支持"
topics: [react-native, capacitor]
description: "为什么 Strata Storage 的原生适配器不能在 React Native 中运行：它们依赖 Capacitor 插件和 Capacitor 运行环境。React Native 应用可以怎么做。"
---

# 对 React Native 的支持

Strata Storage 不注册 React Native 存储适配器。`strata-storage/capacitor` 导出的原生适配器使用 Capacitor 插件，需要 Capacitor 运行环境。React Native 应用不能靠在 `defaultStorages` 中选择 `secure`、`sqlite` 或 `preferences` 来使用它们。

网页或 Capacitor 应用请看 [Capacitor 示例](./capacitor-app.md)和[平台指南](../guides/platforms/capacitor.md)。React Native 请使用带有适用于该运行环境的适配器的存储库。这个包不宣称提供任何 React Native 集成或生物识别选项。
