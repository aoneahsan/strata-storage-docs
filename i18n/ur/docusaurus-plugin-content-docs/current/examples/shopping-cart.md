---
title: "خریداری کی مقامی ٹوکری"
topics: [examples, cart]
description: "Strata Storage میں ایسی چھوٹی ٹوکری رکھیں جو ری لوڈ کے بعد بھی رہے، جبکہ ادائیگی سے پہلے قیمت، اسٹاک، رعایت اور ٹیکس سرور جانچے۔ حدود کے ساتھ۔"
---

# خریداری کی مقامی ٹوکری

`localStorage` میں رکھی ٹوکری براؤزر ری لوڈ ہونے پر بھی رہ سکتی ہے۔ یہ بتاتی ہے کہ خریدار کیا لینا چاہتا ہے، آرڈر کا ریکارڈ نہیں ہے: قیمت، اسٹاک، رعایت اور ٹیکس ادائیگی سے پہلے سرور کو جانچنے ہیں۔

- [ٹوکری محفوظ کرنا اور پڑھنا](#cart)
- [حدود](#limits)

<a id="cart"></a>
## 🛒 ٹوکری محفوظ کرنا اور پڑھنا {#cart}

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

کی موجود نہ ہو تو `readCart()` خالی ٹوکری لوٹاتا ہے۔ یہ بتانے سے پہلے کہ چیز محفوظ ہو گئی، لکھائی کی ناکامی خریدار کو دکھائیں۔

<a id="limits"></a>
## ⚠️ حدود {#limits}

ٹوکری بدلنا ایک ریڈ اور اس کے بعد ایک رائٹ ہے، ایک ہی بار میں مکمل ہونے والی ٹرانزیکشن نہیں۔ دو ٹیبز آپس میں ٹکرا کر ایک دوسرے کی تبدیلیاں مٹا سکتے ہیں۔ خریدار سائن اِن کرے یا ادائیگی کی طرف جائے تو ٹوکری کو سرور پر ٹکراؤ کے کسی اصول کے ساتھ ملائیں اور جانچیں؛ `localStorage` کو اکاؤنٹ کی مشترکہ حالت نہ سمجھیں۔

`query()` محفوظ ویلیوز کے اندر کے فیلڈز سے ملان کرتا ہے۔ یہ اصل کیز یا `key` اور `value.timestamp` جیسے ریپر کے فیلڈز سے نہیں چھان سکتا۔ آپ ٹوکری کے ایونٹس جمع کرتے ہیں تو ایونٹ کا نام اور وقت ہر ویلیو میں لکھیں، پھر اجازت کے بعد رپورٹس کا حساب سرور پر لگائیں۔
