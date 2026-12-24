---
title: "Сервис хранилища для Angular"
topics: [examples, angular]
description: "Оберните экземпляр Strata Storage в сервис Angular, который хранит небольшие черновики в localStorage: подписки, события изменения и их ограничения."
---

# Сервис хранилища для Angular

Сервис Angular может владеть одним экземпляром Strata и открывать компонентам нужные операции. В этом примере небольшие черновики лежат в `localStorage` браузера, адаптер которого посылает события изменения. Аутентификации и общей серверной базы здесь нет.

- [Сервис черновиков](#service)
- [Подписки и ограничения](#subscriptions)

<a id="service"></a>
## 🧩 Сервис черновиков {#service}

```typescript
import { Injectable } from '@angular/core';
import { defineStorage, type StorageChange } from 'strata-storage';

type Draft = {
  title: string;
  status: 'open' | 'closed';
};

@Injectable({ providedIn: 'root' })
export class DraftStorageService {
  private readonly storage = defineStorage({
    namespace: 'angular-drafts',
    defaultStorages: ['localStorage'],
  });

  async save(id: string, draft: Draft): Promise<void> {
    await this.storage.set(`draft:${id}`, draft, { storage: 'localStorage' });
  }

  async load(id: string): Promise<Draft | null> {
    return this.storage.get<Draft>(`draft:${id}`, { storage: 'localStorage' });
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove(`draft:${id}`, { storage: 'localStorage' });
  }

  async listOpen(): Promise<Array<{ key: string; value: Draft }>> {
    return this.storage.query<Draft>({ status: 'open' }, {
      storage: 'localStorage',
    });
  }

  subscribe(onChange: (change: StorageChange) => void): () => void {
    return this.storage.subscribe(change => {
      if (change.key.startsWith('draft:')) onChange(change);
    }, { storage: 'localStorage' });
  }
}
```

Внедрите `DraftStorageService` в компонент, вызывайте его асинхронные методы и показывайте вокруг записи состояние ожидания или ошибки. Для отсутствующего черновика `load()` возвращает `null`. Сервис использует только публичные методы и никогда не лезет в приватное поле `.storage` другого класса.

<a id="subscriptions"></a>
## 🔄 Подписки и ограничения {#subscriptions}

`subscribe()` возвращает функцию отписки. Компонент, который зарегистрировал колбэк, должен вызвать её при уничтожении. Адаптер `localStorage` посылает локальные записи и события хранилища из других вкладок. Адаптер `indexedDB` наблюдение за изменениями не заявляет, поэтому не переносите эту подписку в IndexedDB в расчёте, что она сработает.

`query()` просматривает декодированные локальные значения. Отведите пространство имён только под черновики или добавьте в значение поле, по которому записи различаются. Большие наборы данных пусть запрашивает и сводит ваш сервер.
