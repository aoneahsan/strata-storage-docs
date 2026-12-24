---
title: "Verificar una licencia de marca blanca de Strata Storage"
sidebar_label: "Verificar una licencia"
sidebar_position: 5
topics: [white-label, licensing, verification]
last_update:
  date: 2026-11-14
description: "Comprueba una licencia de marca blanca de Strata Storage por su clave, por el dominio de documentación que la publica o en un sitio con licencia."
---

# Verificar una licencia

Cualquiera puede comprobar una licencia en la [página de verificación](https://stratastorage.aoneahsan.com/verify-license). La verificación la hace nuestro servicio de licencias.

## Por clave {#by-key}

Pega la clave. Empieza con `STRATASTORAGE-WL-` y está en el correo de la licencia de quien la compró y en su certificado. La respuesta muestra el cliente, los dominios, el estado y la fecha hasta la que se incluyen versiones.

## Por dominio {#by-domain}

Escribe el dominio del sitio de documentación del paquete. Un sitio de documentación con licencia publica este archivo:

```text
/.well-known/stratastorage-white-label-license.json
```

La comprobación lee ese archivo y confirma que la clave que indica pertenece a ese dominio.

## En un sitio de documentación con licencia {#on-a-licensed-docs-site}

Una documentación compilada para una licencia lleva su clave. Si se abre en un dominio que la licencia no cubre, o la licencia está revocada, la página muestra un aviso de que la licencia no está activa, con un enlace a la página de verificación. Si la comprobación no puede llegar a nuestro servicio, la documentación se abre con normalidad.
