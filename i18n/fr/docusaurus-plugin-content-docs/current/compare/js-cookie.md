---
title: "Passer de js-cookie à Strata Storage"
sidebar_label: "Depuis js-cookie"
description: "Remplacez les lectures et écritures de js-cookie par l’adaptateur cookie de Strata Storage, et laissez sur js-cookie les cookies que lit un serveur."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de js-cookie à Strata Storage

Lisez ceci avant de changer quoi que ce soit : l’adaptateur cookie de Strata stocke une enveloppe JSON sous un préfixe `strata_`, pas votre valeur nue. Un serveur, ou tout autre script qui lit `theme=dark`, ne la trouvera pas. Les cookies que quelque chose d’autre lit doivent rester sur js-cookie. Ne déplacez que ceux que votre code client est seul à lire.

## Chaque appel js-cookie et sa forme Strata {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`, défini une fois sur l’instance |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([adaptateur cookie](../api/adapters/web/cookies.md)) |

Le `expires` de js-cookie compte en jours ; `ttl` compte en millisecondes. Ici, `secure` et `sameSite` ne sont pas des options par appel.

## Déplacer des cookies par leur nom {#move-named-cookies}

`Cookies.get()` renvoie tous les cookies que la page peut voir, y compris ceux qui ne sont pas à vous : listez donc les vôtres par leur nom.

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

js-cookie n’indique pas l’expiration d’un cookie : la copie doit donc en choisir une. Supprimer l’ancien cookie dans le même passage permet de relancer la boucle sans risque. Si vous aviez défini un `path` ou un `domain` en l’écrivant, passez les mêmes à `Cookies.remove`, sinon l’ancien cookie survit.

L’adaptateur indique une limite de 4 Ko par cookie, et l’enveloppe en occupe une partie : essayez votre valeur la plus longue. JavaScript ne peut écrire de cookies `HttpOnly` avec aucune des deux bibliothèques, et les secrets de session n’ont rien à y faire.

## js-cookie sur le papier {#js-cookie-on-paper}

Vérifié le 24 déc. 2026. Le README de js-cookie parle des cookies et de rien d’autre : il ne dit rien de localStorage, d’IndexedDB, de sessionStorage, de l’URL, des stockages natifs ni d’une seule API entre web et natif. Nous avons retiré ces lignes au lieu de les remplir de « non indiqué ». [Vérifiez vous-même js-cookie](https://github.com/js-cookie/js-cookie), ou voyez les deux sur la [page côte à côte](https://stratastorage.aoneahsan.com/compare/js-cookie).

| Stockage ou capacité | js-cookie | Strata Storage |
|---|---|---|
| Cookies | Oui ([source](https://github.com/js-cookie/js-cookie/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui ([source](https://registry.npmjs.org/js-cookie/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | js-cookie | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/js-cookie/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 3.0.8 | 5.0.0 |
| Taille du bundle | 876 octets avec gzip, 1 639 minifié, version 3.0.8, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 48 285 252, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
