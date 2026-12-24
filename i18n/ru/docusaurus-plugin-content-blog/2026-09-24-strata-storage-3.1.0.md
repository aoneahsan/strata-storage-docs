---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "В Strata Storage 3.1.0 появилась функция importRawSync: она переводит одну чужую запись localStorage или sessionStorage в формат Strata. Есть и исправления."
---

importRawSync забирает одну чужую запись localStorage или sessionStorage; ключи sessionStorage снова с префиксом (ISSUE-13).

<!-- truncate -->

## Добавлено {#added}

- **`importRawSync(rawKey, key, options)`** — забирает ОДНУ чужую запись `localStorage` / `sessionStorage`, названную точным физическим ключом, в ключ Strata и удаляет оригинал. Это путь миграции для данных, которые записала не эта библиотека (хранилище zustand до Strata, обычный `setItem`): неявные пути намеренно никогда их не забирают. Исходная строка сохраняется как есть; если по ключу `key` уже есть значение, оно остаётся, и ничего не переносится. Нашлось при переводе 22 хранилищ zustand в ZTools на Strata.

## Исправлено {#fixed}

- **Ключи `sessionStorage` записывались без префикса** (ISSUE-13). В документации 3.0.0 обе области веб-хранилища пишутся под `strata:`, но конструктор `SessionStorageAdapter` задавал префикс по умолчанию `''` и перекрывал общее значение. Теперь он использует `DEFAULT_WEB_KEY_PREFIX`; существующие ключи с обёрткой без префикса переносятся сами при чтении.

Вся история — в [истории изменений](/reference/changelog). Установка: `yarn add strata-storage@3.1.0`.

Сигнатура, возвращаемое значение и случаи, когда возвращается `null`, описаны в [справке по `importRawSync()`](/api/core/strata#importrawsync).
