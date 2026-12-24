---
title: "Vérifier une licence Strata Storage en marque blanche"
sidebar_label: "Vérifier une licence"
sidebar_position: 5
topics: [white-label, licensing, verification]
last_update:
  date: 2026-11-14
description: "Vérifiez une licence Strata Storage en marque blanche par sa clé, par le domaine de la documentation ou sur le site ; notre service fait chaque contrôle."
---

# Vérifier une licence

Tout le monde peut contrôler une licence sur la [page de vérification](https://stratastorage.aoneahsan.com/verify-license). La vérification est faite par notre service de licences.

## Par clé {#by-key}

Collez la clé. Elle commence par `STRATASTORAGE-WL-` et figure dans l’e-mail de licence de l’acheteur et sur son certificat. La réponse montre le client, les domaines, le statut et la date jusqu’à laquelle les versions sont comprises.

## Par domaine {#by-domain}

Saisissez le domaine du site de documentation du paquet. Un site sous licence fournit ce fichier :

```text
/.well-known/stratastorage-white-label-license.json
```

Le contrôle lit ce fichier et confirme que la clé qu’il nomme appartient à ce domaine.

## Sur un site de documentation sous licence {#on-a-licensed-docs-site}

Une documentation compilée pour une licence porte sa clé. Quand elle s’ouvre sur un domaine que la licence ne couvre pas, ou que la licence est révoquée, la page affiche un avis disant que la licence n’est pas active, avec un lien vers la page de vérification. Si le contrôle ne peut pas joindre notre service, la documentation s’ouvre normalement.
