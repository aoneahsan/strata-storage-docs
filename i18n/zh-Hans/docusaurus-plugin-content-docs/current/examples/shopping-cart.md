---
title: "本地购物车"
topics: [examples, cart]
description: "用 Strata Storage 在浏览器中保留一个重新加载后仍在的小型购物车，而服务器在结账前检查价格、库存、折扣和税费。也说明它的限制。"
---

# 本地购物车

放在 `localStorage` 中的购物车，浏览器重新加载后仍会保留。它是购物者意向的草稿，不是订单记录：结账之前，价格、库存、折扣和税费都必须由服务器检查。

- [保存和读取购物车](#cart)
- [限制](#limits)

<a id="cart"></a>
## 🛒 保存和读取购物车 {#cart}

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

键不存在时，`readCart()` 返回空的购物车。请先把写入失败告诉购物者，不要直接说商品已保存。

<a id="limits"></a>
## ⚠️ 限制 {#limits}

更新购物车是先读取再写入，不是原子事务。两个标签页可能互相竞争，覆盖对方的改动。如果购物者登录或结账，请在服务器上按冲突策略合并并校验购物车；不要把 `localStorage` 当作共享的账户状态。

`query()` 匹配存储的值内部的字段。它不能过滤物理键，也不能过滤 `key` 和 `value.timestamp` 这类包装层字段。如果收集购物车事件，请在每个值中记录事件名称和时间戳，并在获得同意之后在服务器上汇总报告。
