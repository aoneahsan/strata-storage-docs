---
title: "Angular 存储服务"
topics: [examples, angular]
description: "把一个 Strata Storage 实例包进 Angular 服务，在 localStorage 中保存小型草稿，并了解订阅、变更事件和它们的限制。"
---

# Angular 存储服务

Angular 服务可以持有一个 Strata 实例，并提供组件需要的操作。这个示例把小型草稿保存在浏览器的 `localStorage` 中，它的适配器会发出变更事件。它不实现认证，也不是共享的服务器数据库。

- [草稿服务](#service)
- [订阅和限制](#subscriptions)

<a id="service"></a>
## 🧩 草稿服务 {#service}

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

把 `DraftStorageService` 注入组件，调用它的异步方法，并在写入前后显示等待或失败状态。没有草稿时，`load()` 返回 `null`。这个服务只使用公开方法，绝不访问其他类的私有 `.storage` 字段。

<a id="subscriptions"></a>
## 🔄 订阅和限制 {#subscriptions}

`subscribe()` 返回取消订阅的函数。注册了回调的组件，应该在销毁时调用它。`localStorage` 适配器会发出本地写入事件，以及其他标签页的浏览器 storage 事件。`indexedDB` 适配器没有声明支持变更监听，所以不要把这个订阅移到 IndexedDB 后就假定它会触发。

`query()` 会扫描解码后的本地值。请让这个 namespace 只用于草稿，或添加一个字段来区分记录。对于大型数据集，请让服务器查询和汇总记录。
