---
title: "Migrar de @capacitor/preferences"
sidebar_label: "De @capacitor/preferences"
description: "Troque as chamadas do Capacitor Preferences pelo adaptador preferences do Strata Storage, pare de converter valores em texto e copie as chaves no dispositivo."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar de @capacitor/preferences

`@capacitor/preferences` guarda valores de texto em UserDefaults, SharedPreferences e, na web, no `localStorage`. Para alguns ajustes em texto, é a escolha mais simples, e a equipe do Capacitor o mantém. Vale mudar quando as preferências viram um armazenamento entre vários, ou depois de um `JSON.stringify` a mais.

## Chamadas de Preferences sem o envoltório `{ key }` {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` retorna `{ value }` | `storage.get(key, { storage: 'preferences' })` retorna o valor |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` retorna `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` retorna o array |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

Os valores não precisam ser strings. Objetos entram e voltam como objetos.

## Configuração e cópia {#setup-and-copy}

Os adaptadores nativos se registram em tempo de execução e precisam de `npx cap sync` depois que você instala o pacote. Sem isso, o módulo nativo nunca chega aos seus projetos iOS e Android.

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

Isto copia cada valor como a string que ele era. Se você armazenava JSON, aplique `JSON.parse` antes, para não levar adiante a conversão em texto.

Não suponha que as chaves antigas e as novas sejam as mesmas entradas, mesmo que as duas terminem em UserDefaults ou SharedPreferences. Copie e depois leia de volta.

## Conferir em um dispositivo {#check-it-on-a-device}

Um teste no navegador exercita o `localStorage`, não o caminho nativo. Instale uma versão com dados antigos, atualize para a nova e leia uma chave movida no iOS e no Android ([verificação em dispositivo](../guides/platforms/device-verification.md)). Remova o plugin em uma versão posterior.

## O que diz a documentação do Capacitor {#what-the-capacitor-docs-say}

Lido na página de documentação do Capacitor e no registro do npm, em 24 de dez. de 2026. Elas não tratam de IndexedDB, sessionStorage, cookies, URL, Keychain do iOS nem armazenamento seguro do Android; por isso essas linhas ficaram de fora. [Confira você mesmo o @capacitor/preferences](https://capacitorjs.com/docs/apis/preferences) ou veja a [página lado a lado](https://stratastorage.aoneahsan.com/compare/capacitor-preferences).

| Armazenamento ou capacidade | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | Em parte. Usado como alternativa quando roda como PWA, sem escolha direta ([fonte](https://capacitorjs.com/docs/apis/preferences), 24 de dez. de 2026) | Sim |
| Preferências nativas (UserDefaults / SharedPreferences) | Sim ([fonte](https://capacitorjs.com/docs/apis/preferences), 24 de dez. de 2026) | Sim |
| Armazenamentos web e nativos em uma só API | Em parte. Uma só API sobre um armazenamento por plataforma, apenas valores de texto; a página diz que ele não foi feito para servir de banco de dados local ([fonte](https://capacitorjs.com/docs/apis/preferences), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim. @capacitor/core é uma dependência peer ([fonte](https://registry.npmjs.org/@capacitor/preferences/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | @capacitor/preferences | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 9.0.3 | 5.0.0 |
| Tamanho do bundle | 807 bytes com gzip, 1.641 minificado, versão 9.0.3, 24 de dez. de 2026. Só o lado JavaScript; o código nativo não entra na conta | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 1.887.294, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
