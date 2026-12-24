---
description: "साइन इन की UI स्थिति Strata Storage में रखें, जबकि सेशन की लॉगिन जानकारी और अधिकार सर्वर के पास रहें: बुनियादी क्रम, सेशन की स्थिति और अच्छे तरीक़े।"
---

# यूज़र के साइन इन का उदाहरण

Strata Storage क्लाइंट पर की-वैल्यू डेटा रखता है। यह न यूज़र की पहचान करता है, न सेशन देता है, न सर्वर पर अधिकार लागू करता है। ये काम आपके ऐप को करने होंगे। ब्राउज़र ऐप में सेशन की लॉगिन जानकारी सर्वर के दिए `HttpOnly` cookie में रखें; JavaScript और Strata का cookie अडैप्टर ऐसा cookie नहीं बना सकते।

## साइन इन का बुनियादी क्रम {#basic-authentication-flow}

नीचे के एंडपॉइंट उदाहरण वाले ऐप के हैं, Strata Storage के नहीं। सर्वर लॉगिन जानकारी जाँचता है, अपना सेशन cookie सेट या साफ़ करता है, और ब्राउज़र को अकाउंट का सिर्फ़ वही डेटा लौटाता है जो गुप्त नहीं है।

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

UI की पसंद सिर्फ़ सुविधा के लिए है, इस बात का सबूत नहीं कि कोई साइन इन है। ऐप शुरू होने पर सर्वर से सेशन पढ़ें और सर्वर के हर सुरक्षित रूट पर अधिकार जाँचें।

## सेशन की स्थिति {#session-state}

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

ऐप लॉगिन जानकारी को डिवाइस पर Capacitor के नेटिव स्टोरेज में रखता हो, तो पहले नेटिव अडैप्टर रजिस्टर करें और `secure` से पढ़ने की जाँच डिवाइस पर करें। `secure` अडैप्टर सर्वर के साइन इन का सिस्टम नहीं है, और `StorageOptions` में बायोमेट्रिक की शर्त नहीं मिलती।

## सुरक्षा के अच्छे तरीक़े {#security-best-practices}

- साइन इन, साइन आउट, रोल और अकाउंट मिटाने का फ़ैसला सर्वर के हाथ में रखें।
- वैल्यू एन्क्रिप्ट हो सकती है, सिर्फ़ इसलिए ऐक्सेस या रिफ़्रेश टोकन को `localStorage`, `sessionStorage` या JavaScript के लिखे cookie में न रखें।
- Strata की वैल्यू सर्वर को भेजते समय उन्हें ऐसा इनपुट मानें जिस पर भरोसा नहीं किया जा सकता।
- सर्वर साइन आउट की पुष्टि कर दे, तो अकाउंट का अस्थायी UI डेटा साफ़ करें।
- समय-सीमा और रिकवरी को अपने ऐप के असली सेशन API के साथ जाँचें।

## यह भी देखें {#see-also}

- [सेशन की स्थिति के पैटर्न](../guides/patterns/sessions.md)
- [Secure अडैप्टर](../api/adapters/capacitor/secure.md)
- [एन्क्रिप्शन गाइड](../guides/features/encryption.md)
