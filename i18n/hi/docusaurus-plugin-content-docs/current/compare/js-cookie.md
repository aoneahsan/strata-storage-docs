---
title: "js-cookie से Strata Storage पर आना"
sidebar_label: "js-cookie से"
description: "js-cookie से पढ़ने-लिखने की जगह Strata Storage का cookie अडैप्टर लगाएँ, एट्रिब्यूट मिलाएँ, और जानें कि सर्वर के पढ़े जाने वाले cookies js-cookie पर ही क्यों रहें।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# js-cookie से आना

कुछ भी बदलने से पहले यह पढ़ें: Strata का cookie अडैप्टर `strata_` प्रीफ़िक्स के नीचे एक JSON रैपर रखता है, आपकी सीधी वैल्यू नहीं। `theme=dark` पढ़ने वाले सर्वर या किसी और स्क्रिप्ट को वह नहीं मिलेगी। जिन cookies को कोई और भी पढ़ता है, वे js-cookie पर ही रहें। सिर्फ़ वही cookies लाएँ जिन्हें अकेले आपका क्लाइंट कोड पढ़ता है।

## js-cookie की हर कॉल और Strata में उसका रूप {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`, इंस्टेंस पर एक बार सेट |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })` ([cookie अडैप्टर](../api/adapters/web/cookies.md)) |

js-cookie का `expires` दिन गिनता है; `ttl` मिलीसेकंड गिनता है। यहाँ `secure` और `sameSite` हर कॉल के विकल्प नहीं हैं।

## नाम लेकर cookies कॉपी करें {#move-named-cookies}

`Cookies.get()` वे सारे cookies लौटाता है जो पेज को दिखते हैं, वे भी जो आपके नहीं हैं। इसलिए अपने cookies के नाम ख़ुद लिखें।

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

js-cookie किसी cookie की समय-सीमा नहीं बताता, इसलिए कॉपी करते समय वह ख़ुद चुननी पड़ती है। उसी चक्कर में पुराना cookie हटा देने से लूप दोबारा चलाना सुरक्षित रहता है। लिखते समय `path` या `domain` दिया था, तो `Cookies.remove` को भी वही दें, नहीं तो पुराना cookie बचा रह जाएगा।

अडैप्टर हर cookie के लिए 4 KB की सीमा बताता है, और उसका कुछ हिस्सा रैपर में जाता है, इसलिए अपनी सबसे लंबी वैल्यू आज़माकर देखें। `HttpOnly` cookies को JavaScript दोनों में से किसी लाइब्रेरी से नहीं लिख सकता, और सेशन की गुप्त जानकारी इन cookies में नहीं रखनी चाहिए।

## js-cookie के पेजों पर {#js-cookie-on-paper}

जाँच: 24 दिसंबर 2026। js-cookie का README सिर्फ़ cookies के बारे में है, इसलिए localStorage, IndexedDB, sessionStorage, URL, नेटिव स्टोर या वेब और नेटिव पर एक ही API के बारे में कुछ नहीं कहता। उन पंक्तियों में "नहीं लिखा" भरने के बजाय हमने उन्हें हटा दिया है। [js-cookie को ख़ुद देखें](https://github.com/js-cookie/js-cookie), या दोनों को [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/js-cookie) पर साथ देखें।

| स्टोर या क्षमता | js-cookie | Strata Storage |
|---|---|---|
| Cookies | हाँ ([स्रोत](https://github.com/js-cookie/js-cookie/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ ([स्रोत](https://registry.npmjs.org/js-cookie/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | js-cookie | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/js-cookie/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 3.0.8 | 5.0.0 |
| बंडल का आकार | gzip के बाद 876 बाइट, मिनिफ़ाई 1,639, वर्शन 3.0.8, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 48,285,252, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/js-cookie)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
