---
title: "Carrito de compras local"
topics: [examples, cart]
description: "Guarda en Strata Storage un carrito pequeño que sobrevive a una recarga, mientras el servidor comprueba precios, existencias, descuentos e impuestos."
---

# Carrito de compras local

Un carrito en `localStorage` puede sobrevivir a una recarga del navegador. Es un borrador de lo que la persona quiere comprar, no un pedido: el servidor debe comprobar precios, existencias, descuentos e impuestos antes del pago.

- [Guardar y leer un carrito](#cart)
- [Límites](#limits)

<a id="cart"></a>
## 🛒 Guardar y leer un carrito {#cart}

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

`readCart()` devuelve un carrito vacío cuando la clave no existe. Muestra los fallos de escritura al comprador antes de decir que un artículo se guardó.

<a id="limits"></a>
## ⚠️ Límites {#limits}

Actualizar el carrito es leer y luego escribir, no una transacción atómica. Dos pestañas pueden competir y sobrescribir los cambios de la otra. Si la persona inicia sesión o va a pagar, fusiona y valida el carrito en tu servidor con una política de conflictos; no trates `localStorage` como un estado compartido de la cuenta.

`query()` compara campos dentro de los valores guardados. No puede filtrar claves físicas ni campos del envoltorio como `key` y `value.timestamp`. Si recopilas eventos del carrito, registra el nombre y la marca de tiempo del evento en cada valor, y luego calcula los informes en el servidor después de obtener el consentimiento.
