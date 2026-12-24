---
title: "Panier d’achat local"
topics: [examples, cart]
description: "Gardez un petit panier dans Strata Storage qui survit à un rechargement, pendant que le serveur vérifie prix, stock, remises et taxes avant le paiement."
---

# Panier d’achat local

Un panier dans `localStorage` peut survivre à un rechargement du navigateur. C’est un brouillon de l’intention du client, pas une commande : les prix, le stock, les remises et les taxes doivent être vérifiés par le serveur avant le paiement.

- [Enregistrer et lire un panier](#cart)
- [Limites](#limits)

<a id="cart"></a>
## 🛒 Enregistrer et lire un panier {#cart}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'shop-cart' });
const cartOptions = { storage: 'localStorage' as const };

type CartItem = { productId: string; name: string; quantity: number };
type Cart = { items: CartItem[] };

async function readCart(): Promise<Cart> {
  return (await storage.get<Cart>('cart', cartOptions)) ?? { items: [] };
}

async function addItem(productId: string, name: string, quantity = 1): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Quantity must be a positive whole number.');
  }

  const cart = await readCart();
  const item = cart.items.find(entry => entry.productId === productId);
  if (item) item.quantity += quantity;
  else cart.items.push({ productId, name, quantity });
  await storage.set('cart', cart, cartOptions);
}

async function removeItem(productId: string): Promise<void> {
  const cart = await readCart();
  cart.items = cart.items.filter(item => item.productId !== productId);
  await storage.set('cart', cart, cartOptions);
}

async function clearCart(): Promise<void> {
  await storage.remove('cart', cartOptions);
}
```

`readCart()` renvoie un panier vide quand la clé est absente. Montrez les échecs d’écriture au client avant de dire qu’un article a été enregistré.

<a id="limits"></a>
## ⚠️ Limites {#limits}

Une mise à jour du panier est une lecture suivie d’une écriture, pas une transaction atomique. Deux onglets peuvent entrer en concurrence et écraser leurs changements. Si le client se connecte ou passe au paiement, fusionnez et validez le panier sur votre serveur avec une politique de conflits ; ne traitez pas `localStorage` comme un état de compte partagé.

`query()` compare les champs à l’intérieur des valeurs stockées. Elle ne peut pas filtrer les clés physiques ni les champs de l’enveloppe comme `key` et `value.timestamp`. Si vous collectez des événements de panier, notez le nom de l’événement et l’horodatage dans chaque valeur, puis agrégez les rapports sur le serveur après consentement.
