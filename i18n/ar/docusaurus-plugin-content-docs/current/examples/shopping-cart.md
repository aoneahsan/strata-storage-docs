---
title: "عربة تسوق محلية"
topics: [examples, cart]
description: "حفظ عربة صغيرة في المتصفح مع Strata Storage تبقى بعد إعادة التحميل، بينما يتحقق الخادم من الأسعار والمخزون والخصومات والضريبة قبل الدفع. مع حدودها."
---

# عربة تسوق محلية

تبقى العربة المخزّنة في `localStorage` بعد إعادة تحميل المتصفح. وهي مسودة لما ينوي المتسوق شراءه، لا سجل طلب: يجب أن يتحقق الخادم من الأسعار والمخزون والخصومات والضريبة قبل الدفع.

- [حفظ العربة وقراءتها](#cart)
- [الحدود](#limits)

<a id="cart"></a>
## 🛒 حفظ العربة وقراءتها {#cart}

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

تعيد `readCart()` عربة فارغة عندما يكون المفتاح غير موجود. وينبغي إظهار فشل الكتابة للمتسوق قبل القول إن المنتج حُفظ.

<a id="limits"></a>
## ⚠️ الحدود {#limits}

تحديث العربة قراءة تتبعها كتابة، لا معاملة ذرية. فقد تتسابق علامتا تبويب وتمحو إحداهما تغييرات الأخرى. وعندما يسجّل المتسوق دخوله أو يتابع إلى الدفع، تُدمج العربة ويُتحقق منها على الخادم وفق سياسة تعارض؛ ولا يصح اعتبار `localStorage` حالة مشتركة للحساب.

تطابق `query()` الحقول داخل القيم المخزّنة. ولا تستطيع تصفية المفاتيح الفعلية ولا حقول الغلاف مثل `key` و`value.timestamp`. وعند جمع أحداث العربة، يُسجَّل اسم الحدث والطابع الزمني في كل قيمة، ثم تُجمع التقارير على الخادم بعد الموافقة.
