---
title: "Interroger les valeurs stockées"
topics: [examples, query]
description: "Interrogez les valeurs décodées de Strata Storage avec les opérateurs et options pris en charge, dans un aller-retour navigateur, et voyez les limites."
---

# Interroger les valeurs stockées

`query()` de Strata Storage lit les valeurs de l’adaptateur choisi et compare les champs de la valeur décodée. Elle n’interroge ni les clés de stockage, ni les métadonnées de l’enveloppe, ni les index de base de données.

- [Un aller-retour dans le navigateur](#round-trip)
- [Opérateurs et options de résultat](#operators)
- [Limites](#limits)

<a id="round-trip"></a>
## 🔎 Un aller-retour dans le navigateur {#round-trip}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('member:1', {
  name: 'Sam', status: 'active', age: 27, tags: ['team'],
}, { storage: 'memory' });
await storage.set('member:2', {
  name: 'Lee', status: 'paused', age: 19, tags: ['trial'],
}, { storage: 'memory' });

const active = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({ status: 'active' }, { storage: 'memory' });
// active contains { key: 'member:1', value: { ... } }
```

L’objet passé à `query()` nomme directement les champs de la valeur. Utilisez `status`, pas `value.status` ; la `key` renvoyée est hors de la valeur et n’est pas un champ de condition.

<a id="operators"></a>
## 🧭 Opérateurs et options de résultat {#operators}

```typescript
const adultsInTeam = await storage.query<{
  name: string;
  status: string;
  age: number;
  tags: string[];
}>({
  age: { $gte: 18 },
  tags: { $in: ['team'] },
}, {
  storage: 'memory',
  sort: { age: -1 },
  skip: 0,
  limit: 10,
});
```

Les comparaisons prises en charge comprennent `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$regex`, `$exists` et `$type`. `$and`, `$or` et `$not` combinent les conditions. `$in` retient un champ tableau quand l’une des valeurs listées y figure ; il n’examine pas les étiquettes de l’enveloppe de Strata.

`sort`, `skip` et `limit` mettent en forme le tableau renvoyé après la comparaison. `select` ne garde que certains champs de la valeur. Le résultat reste un tableau d’enregistrements `{ key, value }`.

<a id="limits"></a>
## ⚠️ Limites {#limits}

`query()` parcourt les clés de l’adaptateur choisi et décode leurs valeurs. Les adaptateurs `indexedDB` et `sqlite` n’exposent pas d’index de base de données dans `StrataConfig`. Pour des données volumineuses ou partagées, interrogez et agrégez sur votre serveur ; cette API côté client est faite pour des données locales limitées.
