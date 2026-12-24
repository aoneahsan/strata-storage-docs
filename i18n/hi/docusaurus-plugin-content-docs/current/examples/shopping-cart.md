---
title: "लोकल शॉपिंग कार्ट"
topics: [examples, cart]
description: "Strata Storage में ब्राउज़र का छोटा कार्ट रखें जो रीलोड के बाद भी रहे, जबकि चेकआउट से पहले दाम, स्टॉक, छूट और टैक्स सर्वर जाँचे। सीमाएँ भी यहाँ हैं।"
---

# लोकल शॉपिंग कार्ट

`localStorage` में रखा कार्ट ब्राउज़र रीलोड होने पर भी बना रह सकता है। यह ग्राहक के इरादे का ड्राफ़्ट है, ऑर्डर का रिकॉर्ड नहीं: दाम, स्टॉक, छूट और टैक्स चेकआउट से पहले सर्वर को जाँचने होंगे।

- [कार्ट सहेजें और पढ़ें](#cart)
- [सीमाएँ](#limits)

<a id="cart"></a>
## 🛒 कार्ट सहेजें और पढ़ें {#cart}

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

की न हो, तो `readCart()` ख़ाली कार्ट लौटाता है। लिखाई विफल हो, तो चीज़ सहेजी जाने की बात कहने से पहले ग्राहक को यह बताएँ।

<a id="limits"></a>
## ⚠️ सीमाएँ {#limits}

कार्ट बदलना यानी पहले पढ़ना और फिर लिखना; यह एक साथ पूरा होने वाला ट्रांज़ैक्शन नहीं है। दो टैब टकराकर एक-दूसरे के बदलाव मिटा सकते हैं। ग्राहक साइन इन या चेकआउट करे, तो कार्ट को सर्वर पर टकराव के नियम के साथ मिलाएँ और जाँचें; `localStorage` को अकाउंट की साझा स्थिति न मानें।

`query()` स्टोर की हुई वैल्यू के अंदर के फ़ील्ड मिलाता है। असली कीज़ या `key` और `value.timestamp` जैसे रैपर के फ़ील्ड से वह नहीं छाँट सकता। कार्ट के इवेंट जमा करने हों, तो हर वैल्यू में इवेंट का नाम और टाइमस्टैंप रखें, फिर सहमति मिलने के बाद रिपोर्ट सर्वर पर बनाएँ।
