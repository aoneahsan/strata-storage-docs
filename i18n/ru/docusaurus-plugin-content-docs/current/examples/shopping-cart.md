---
title: "Локальная корзина"
topics: [examples, cart]
description: "Небольшая корзина в Strata Storage, которая переживает перезагрузку браузера, а цены, наличие, скидки и налог до оформления заказа проверяет сервер."
---

# Локальная корзина

Корзина в `localStorage` переживает перезагрузку браузера. Это черновик намерений покупателя, а не запись о заказе: цены, наличие, скидки и налог до оформления должен проверить сервер.

- [Сохранение и чтение корзины](#cart)
- [Ограничения](#limits)

<a id="cart"></a>
## 🛒 Сохранение и чтение корзины {#cart}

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

Если ключа нет, `readCart()` возвращает пустую корзину. Сообщайте покупателю о неудачной записи, прежде чем говорить, что товар сохранён.

<a id="limits"></a>
## ⚠️ Ограничения {#limits}

Обновление корзины — это чтение, а затем запись, а не атомарная транзакция. Две вкладки могут обогнать друг друга и затереть изменения. Когда покупатель входит в аккаунт или оформляет заказ, объединяйте и проверяйте корзину на сервере по правилам конфликтов; не считайте `localStorage` общим состоянием аккаунта.

`query()` сопоставляет поля внутри сохранённых значений. Отбирать по физическим ключам или полям обёртки, таким как `key` и `value.timestamp`, он не умеет. Если вы собираете события корзины, записывайте имя события и отметку времени в каждое значение, а отчёты сводите на сервере после согласия пользователя.
