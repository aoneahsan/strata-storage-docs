---
title: "Переход с js-cookie на Strata Storage"
sidebar_label: "С js-cookie"
description: "Замените чтение и запись js-cookie адаптером cookies из Strata Storage, сопоставьте атрибуты и узнайте, почему cookie для сервера лучше оставить как есть."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Переход с js-cookie

Прочитайте это, прежде чем что-то менять: адаптер cookie в Strata хранит обёртку JSON под префиксом `strata_`, а не само значение. Сервер или любой другой скрипт, который ждёт `theme=dark`, его не найдёт. Cookie, которые читает кто-то ещё, оставьте в js-cookie. Переносите только те, которые читает один ваш клиентский код.

## Каждый вызов js-cookie и его вид в Strata {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`, задаётся один раз на экземпляре |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([адаптер cookie](../api/adapters/web/cookies.md)) |

В js-cookie `expires` считает дни, а `ttl` — миллисекунды. Задать `secure` и `sameSite` для отдельного вызова здесь нельзя.

## Перенос cookie по именам {#move-named-cookies}

`Cookies.get()` возвращает все cookie, видимые странице, в том числе чужие, поэтому перечислите свои по именам.

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

js-cookie не сообщает срок действия cookie, поэтому при копировании его нужно выбрать заново. Старая cookie удаляется тут же, и цикл можно безопасно повторить. Если при записи вы задавали `path` или `domain`, передайте те же значения в `Cookies.remove`, иначе старая cookie останется.

Адаптер сообщает предел в 4 KB на одну cookie, и часть занимает обёртка, поэтому проверьте своё самое длинное значение. Записать cookie `HttpOnly` из JavaScript нельзя ни одной из библиотек, и секретам сессии здесь не место.

## js-cookie на бумаге {#js-cookie-on-paper}

Проверено 24 декабря 2026. README js-cookie посвящён только cookie, поэтому о localStorage, IndexedDB, sessionStorage, URL, нативных хранилищах и едином API для веба и нативных платформ в нём ничего нет. Мы убрали эти строки, а не заполняли их словами «не указано». [Проверьте js-cookie сами](https://github.com/js-cookie/js-cookie) или посмотрите обе библиотеки рядом на [странице сравнения](https://stratastorage.aoneahsan.com/compare/js-cookie).

| Хранилище или возможность | js-cookie | Strata Storage |
|---|---|---|
| Cookie | Да ([источник](https://github.com/js-cookie/js-cookie/blob/main/README.md), 24 декабря 2026) | Да |
| Нет зависимостей во время выполнения | Да ([источник](https://registry.npmjs.org/js-cookie/latest), 24 декабря 2026) | Да |

| Факт о пакете | js-cookie | Strata Storage |
|---|---|---|
| Лицензия | MIT ([источник](https://registry.npmjs.org/js-cookie/latest)) | MIT ([источник](https://registry.npmjs.org/strata-storage/latest)) |
| Версия в npm | 3.0.8 | 5.0.0 |
| Размер бандла | 876 байт в gzip, 1 639 после минификации, версия 3.0.8, 24 декабря 2026 | 23 101 байт в gzip, 83 615 после минификации, версия 5.0.0, 24 декабря 2026 |
| Загрузки за неделю | 48 285 252 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220 за период с 16 декабря 2026 по 22 декабря 2026 ([источник](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Оба размера мы измерили сами 24 декабря 2026: esbuild 0.28.2, основная точка входа целиком, минификация, без peer-зависимостей, затем gzip.
