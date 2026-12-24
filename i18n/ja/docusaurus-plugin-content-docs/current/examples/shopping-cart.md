---
title: "ローカルのショッピングカート"
topics: [examples, cart]
description: "再読み込みしても残る小さなカートを、ブラウザーの Strata Storage に置く。購入手続きの前に、価格、在庫、割引、税はサーバーが確かめます。制限も説明します。"
---

# ローカルのショッピングカート

`localStorage` に置いたカートは、ブラウザーを再読み込みしても残せます。これは買い物客が選んだものの下書きで、注文の記録ではありません。価格、在庫、割引、税は、購入手続きの前に必ずサーバーで確かめてください。

- [カートを保存して読み取る](#cart)
- [制限](#limits)

<a id="cart"></a>
## 🛒 カートを保存して読み取る {#cart}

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

キーがないとき、`readCart()` は空のカートを返します。書き込みに失敗したら、商品を保存したと伝える前に、買い物客にそのことを示してください。

<a id="limits"></a>
## ⚠️ 制限 {#limits}

カートの更新は、読み取りの後に書き込みをするもので、アトミックなトランザクションではありません。2 つのタブが競合し、互いの変更を上書きすることがあります。買い物客がログインするか購入手続きに進んだら、競合時の方針に沿ってサーバーでカートを統合し、検証してください。`localStorage` を、アカウントで共有する状態として扱わないでください。

`query()` が照合するのは、保存した値の中のフィールドです。物理的なキーや、`key`、`value.timestamp` などのラッパーのフィールドでは絞り込めません。カートのイベントを集めるなら、イベント名とタイムスタンプをそれぞれの値に記録し、同意を得た後にサーバーで集計してください。
