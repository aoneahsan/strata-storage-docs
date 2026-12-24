---
title: "Pasar a Strata Storage"
sidebar_label: "Resumen"
description: "Guías paso a paso para pasar a Strata Storage desde localForage, Dexie.js, @capacitor/preferences y otras nueve bibliotecas de almacenamiento, con datos fechados."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Pasar a Strata Storage

Cada guía de abajo relaciona las llamadas de una biblioteca con `storage.set()` y compañía, muestra cómo copiar los datos que ya tienes y dice cuándo no conviene cambiar. Varias de estas bibliotecas son la mejor opción para una tarea más acotada.

Todas siguen el mismo orden: instala Strata junto a la biblioteca anterior, copia una sola vez detrás de una marca, vuelve a leer claves reales y quita la biblioteca anterior en una versión posterior, para que, si vuelves atrás, los datos sigan ahí.

| Biblioteca | Qué es | Última comprobación |
|---|---|---|
| [localForage](./localforage.md) | Un almacén asíncrono de clave y valor para navegadores que escribe en IndexedDB o WebSQL y recurre a localStorage, con una API como la de localStorage. | 24 dic 2026 |
| [idb-keyval](./idb-keyval.md) | Un almacén de clave y valor muy pequeño, con promesas, sobre IndexedDB, con get, set, del y algunas funciones por lotes. | 24 dic 2026 |
| [Dexie.js](./dexie.md) | Una biblioteca que envuelve IndexedDB con esquema, consultas y operaciones en bloque, más un servicio de sincronización de pago opcional llamado Dexie Cloud. | 24 dic 2026 |
| [store2](./store2.md) | Un envoltorio pequeño sobre localStorage y sessionStorage que agrega manejo de JSON, espacios de nombres y un área que dura lo que dura la página. | 24 dic 2026 |
| [@capacitor/preferences](./capacitor-preferences.md) | El plugin oficial de Capacitor para un almacén pequeño de cadenas con clave y valor, sobre UserDefaults en iOS, SharedPreferences en Android y localStorage en la web. | 24 dic 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | Un plugin de la comunidad de Capacitor para guardar secretos de texto en Keychain de iOS y en SharedPreferences protegidas con Android Keystore. | 24 dic 2026 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | Un plugin de Capacitor 9 para almacenamiento seguro de clave y valor en Keychain de iOS (con sincronización opcional de iCloud Keychain) y, en Android, en un archivo de la app cifrado con AES-GCM mediante una clave de Android KeyStore. | 24 dic 2026 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | Un plugin de la comunidad de Capacitor para bases de datos SQLite nativas y en Electron, con cifrado SQLCipher en nativo y una capa web mediante jeep-sqlite. | 24 dic 2026 |
| [@ionic/storage](./ionic-storage.md) | La utilidad de almacenamiento de clave y valor de Ionic, construida sobre localForage: IndexedDB y localStorage de fábrica, SQLite con un driver adicional y cifrado con Ionic Secure Storage. | 24 dic 2026 |
| [idb](./idb.md) | Una biblioteca pequeña que refleja la API de IndexedDB con promesas y mejoras de uso, para navegadores modernos. | 24 dic 2026 |
| [unstorage](./unstorage.md) | Una capa universal de clave y valor de UnJS con drivers que se montan para memoria, sistema de archivos, almacenamiento del navegador, Capacitor Preferences, bases de datos y almacenes de objetos en la nube. | 24 dic 2026 |
| [js-cookie](./js-cookie.md) | Una API de JavaScript pequeña, del lado del cliente, para leer, escribir y borrar cookies con sus atributos. | 24 dic 2026 |

Los datos de cada guía salen de las páginas de esa biblioteca y del registro de npm, con una fuente y una fecha junto a cada uno. Las [páginas comparativas](https://stratastorage.aoneahsan.com/compare) del sitio principal ponen esos mismos datos lado a lado.
