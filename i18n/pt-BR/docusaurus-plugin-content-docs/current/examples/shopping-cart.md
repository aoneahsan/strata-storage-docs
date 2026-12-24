---
title: "Carrinho de compras local"
topics: [examples, cart]
description: "Mantenha no Strata Storage um pequeno carrinho que sobrevive ao recarregar, enquanto o servidor confere preços, estoque, descontos e impostos na compra."
---

# Carrinho de compras local

Um carrinho no `localStorage` pode sobreviver a um recarregamento do navegador. Ele é um rascunho da intenção de quem compra, não um registro de pedido: preços, estoque, descontos e impostos devem ser conferidos pelo servidor antes da finalização da compra.

- [Salvar e ler um carrinho](#cart)
- [Limites](#limits)

<a id="cart"></a>
## 🛒 Salvar e ler um carrinho {#cart}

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

`readCart()` retorna um carrinho vazio quando a chave não existe. Mostre as falhas de gravação antes de dizer que um item foi salvo.

<a id="limits"></a>
## ⚠️ Limites {#limits}

Uma atualização do carrinho é uma leitura seguida de uma gravação, não uma transação atômica. Duas abas podem competir e sobrescrever as mudanças uma da outra. Se a pessoa entra na conta ou finaliza a compra, mescle e valide o carrinho no seu servidor com uma política de conflitos; não trate o `localStorage` como estado compartilhado da conta.

`query()` compara campos dentro dos valores armazenados. Não consegue filtrar chaves físicas nem campos do envelope como `key` e `value.timestamp`. Se você coleta eventos do carrinho, registre em cada valor o nome do evento e o horário e depois agregue os relatórios no servidor, com consentimento.
