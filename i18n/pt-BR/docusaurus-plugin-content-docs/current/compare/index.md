---
title: "Migrar para o Strata Storage"
sidebar_label: "Visão geral"
description: "Guias passo a passo para migrar para o Strata Storage a partir de localForage, Dexie.js, @capacitor/preferences e outras nove bibliotecas, com fatos datados."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar para o Strata Storage

Cada guia abaixo associa as chamadas de uma biblioteca a `storage.set()` e companhia, mostra como copiar os dados que você já tem e diz quando não vale a pena mudar. Várias dessas bibliotecas são a melhor escolha para um trabalho mais específico.

Todos seguem a mesma ordem: instalar o Strata ao lado da biblioteca antiga, copiar uma vez atrás de uma marca de controle, ler chaves reais de volta e só remover a biblioteca antiga em uma versão posterior, para que uma volta atrás ainda encontre seus dados.

| Biblioteca | O que é | Última conferência |
|---|---|---|
| [localForage](./localforage.md) | Um armazenamento de chave e valor assíncrono para navegadores que grava em IndexedDB ou WebSQL e recorre ao localStorage, com uma API parecida com a do localStorage. | 24 de dez. de 2026 |
| [idb-keyval](./idb-keyval.md) | Um armazenamento de chave e valor bem pequeno, com promises sobre IndexedDB: get, set, del e algumas funções em lote. | 24 de dez. de 2026 |
| [Dexie.js](./dexie.md) | Uma biblioteca sobre IndexedDB com esquema, consultas e operações em massa, além de um serviço pago e opcional de sincronização chamado Dexie Cloud. | 24 de dez. de 2026 |
| [store2](./store2.md) | Uma camada pequena sobre localStorage e sessionStorage que acrescenta JSON, namespaces e uma área que dura enquanto a página estiver aberta. | 24 de dez. de 2026 |
| [@capacitor/preferences](./capacitor-preferences.md) | O plugin oficial do Capacitor para um pequeno armazenamento de chave e valor em texto, sobre UserDefaults no iOS, SharedPreferences no Android e localStorage na web. | 24 de dez. de 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | Um plugin Capacitor da comunidade que guarda segredos em texto no Keychain do iOS e em SharedPreferences protegidas pelo Android Keystore. | 24 de dez. de 2026 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | Um plugin para Capacitor 9 de armazenamento seguro de chave e valor no Keychain do iOS (com sincronização opcional do iCloud Keychain) e, no Android, em um arquivo do app criptografado em AES-GCM com uma chave do Android KeyStore. | 24 de dez. de 2026 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | Um plugin Capacitor da comunidade para bancos SQLite nativos e Electron, com criptografia SQLCipher no nativo e uma camada web por jeep-sqlite. | 24 de dez. de 2026 |
| [@ionic/storage](./ionic-storage.md) | O utilitário de chave e valor do Ionic, construído sobre o localForage: IndexedDB e localStorage de fábrica, SQLite com um driver extra, criptografia com o Ionic Secure Storage. | 24 de dez. de 2026 |
| [idb](./idb.md) | Uma biblioteca pequena que reproduz a API do IndexedDB com promises e correções de usabilidade, para navegadores modernos. | 24 de dez. de 2026 |
| [unstorage](./unstorage.md) | Uma camada universal de chave e valor da UnJS, com drivers montáveis para memória, sistema de arquivos, armazenamento do navegador, Capacitor Preferences, bancos de dados e armazenamento de objetos na nuvem. | 24 de dez. de 2026 |
| [js-cookie](./js-cookie.md) | Uma pequena API JavaScript no cliente para ler, gravar e excluir cookies com seus atributos. | 24 de dez. de 2026 |

Os fatos de cada guia vêm das páginas da própria biblioteca e do registro do npm, com a fonte e a data ao lado de cada um. As [páginas de comparação](https://stratastorage.aoneahsan.com/compare) do site principal colocam os mesmos fatos lado a lado.
