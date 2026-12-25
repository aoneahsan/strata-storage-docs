---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "Зашифрованные записи больше не держат в памяти каждый производный ключ, а шесть параметров, которые никогда ничего не делали, помечены как устаревшие."
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Что изменилось в Strata Storage 5.0.1? {#what-changed-in-strata-storage-501}

У кэша ключей шифрования появился предел. [Каждая зашифрованная запись](/guides/features/encryption/) использует новую соль, поэтому каждая добавляла производный ключ, который оставался в памяти до закрытия страницы. Теперь хранятся 100 самых новых.

<!-- truncate -->

[Параметры, которые никогда ничего не делали](/configuration/), теперь так и помечены: `native`, `cache` верхнего уровня, `performance`, `debug.logOperations`, `debug.logPerformance` и `sync.interval`. Они по-прежнему проходят проверку типов и по-прежнему ни на что не влияют; следующая мажорная версия их удалит.

`rxjs`, который импортирует `strata-storage/angular`, объявлен необязательной peer-зависимостью. Самые большие файлы исходного кода разделены на файлы поменьше. То, что экспортирует пакет, и его поведение не изменились.

Обновление приложения на Capacitor 9:

```bash
yarn add strata-storage@5.0.1
```

Запись о релизе — в [полной истории изменений](https://stratastorage-docs.aoneahsan.com/reference/changelog/).
