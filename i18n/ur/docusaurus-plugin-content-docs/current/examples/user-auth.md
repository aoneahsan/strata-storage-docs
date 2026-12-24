---
description: "سائن اِن کی UI حالت Strata Storage میں رکھیں، جبکہ سیشن کی لاگ اِن معلومات اور اجازتیں سرور کے پاس رہیں: بنیادی طریقہ، سیشن کی حالت اور اچھے طریقے۔"
---

# صارف کی تصدیق کی مثال

Strata Storage کلائنٹ کی طرف کی/ویلیو ڈیٹا رکھتا ہے۔ یہ نہ صارف کی تصدیق کرتا ہے، نہ سیشن جاری کرتا ہے، نہ سرور پر اجازتیں لاگو کرتا ہے۔ یہ کام آپ کی ایپ کو کرنے ہیں۔ براؤزر ایپ میں سیشن کی لاگ اِن معلومات سرور کی جاری کی ہوئی `HttpOnly` cookie میں رکھیں؛ JavaScript اور Strata کا cookie اڈاپٹر ایسی cookie نہیں بنا سکتے۔

## تصدیق کا بنیادی طریقہ {#basic-authentication-flow}

نیچے کے اینڈ پوائنٹس مثال والی ایپ کے ہیں، Strata Storage کے نہیں۔ سرور لاگ اِن معلومات جانچتا ہے، سیشن کی cookie سیٹ یا صاف کرتا ہے، اور براؤزر کو اکاؤنٹ کا صرف وہ ڈیٹا لوٹاتا ہے جو راز نہیں۔

```typescript
import { defineStorage } from 'strata-storage';

const uiStorage = defineStorage({
  namespace: 'account-ui',
  defaultStorages: ['sessionStorage', 'memory'],
});

async function signIn(email: string, password: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Sign-in failed');

  const account = await response.json();
  await uiStorage.set('lastAccountView', account.defaultView, {
    storage: 'sessionStorage',
  });
  return account;
}

async function signOut() {
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Sign-out failed');
  await uiStorage.clear({ storage: 'sessionStorage' });
}
```

UI کی ترجیح محض سہولت کے لیے ہے، اس بات کا ثبوت نہیں کہ کوئی سائن اِن ہے۔ ایپ شروع ہونے پر سیشن سرور سے پڑھیں اور ہر محفوظ راستے پر رسائی کی جانچ سرور پر کریں۔

## سیشن کی حالت {#session-state}

```typescript
async function loadAccount() {
  const response = await fetch('/api/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not load the session');
  return response.json();
}
```

ایپ مقامی لاگ اِن معلومات کے لیے Capacitor کی نیٹو اسٹوریج استعمال کرتی ہے تو پہلے نیٹو اڈاپٹرز رجسٹر کریں اور ڈیوائس پر `secure` کا ریڈ پاتھ جانچیں۔ `secure` اڈاپٹر سرور کی تصدیق کا نظام نہیں ہے، اور `StorageOptions` میں بایومیٹرک کی شرط کا کوئی آپشن نہیں دیتا۔

## سیکیورٹی کے اچھے طریقے {#security-best-practices}

- سائن اِن، سائن آؤٹ، کردار اور اکاؤنٹ مٹانے کا اختیار سرور کے پاس رکھیں۔
- صرف اس لیے کہ ویلیو انکرپٹ ہو سکتی ہے، ایکسیس یا ریفریش ٹوکن `localStorage`، `sessionStorage` یا JavaScript کی لکھی ہوئی cookie میں نہ رکھیں۔
- Strata کی ویلیوز سرور کو بھیجتے وقت انہیں ناقابلِ بھروسا ان پٹ سمجھیں۔
- سرور سائن آؤٹ کی تصدیق کر دے تو اکاؤنٹ کا عارضی UI ڈیٹا صاف کریں۔
- میعاد ختم ہونا اور ریکوری اپنی ایپ کے اصل سیشن API کے ساتھ جانچیں۔

## یہ بھی دیکھیں {#see-also}

- [سیشن کی حالت کے طریقے](../guides/patterns/sessions.md)
- [Secure اڈاپٹر](../api/adapters/capacitor/secure.md)
- [انکرپشن گائیڈ](../guides/features/encryption.md)
