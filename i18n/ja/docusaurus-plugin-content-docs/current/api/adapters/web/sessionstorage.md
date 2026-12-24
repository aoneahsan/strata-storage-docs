---
description: "Strata Storage の sessionStorage アダプターは、1 つのブラウザータブが閉じるまで値を保存します：セットアップ、オプション、タブごとの分離、セッションの値の後片付け。"
---

# SessionStorage アダプター

sessionStorage API を使う、セッション単位のブラウザーストレージです。

## 概要 {#overview}

SessionStorage アダプターは、ブラウザーのタブやウィンドウのセッションの間だけ残る一時的なストレージです。タブを閉じるとデータは消えます。

### できること {#capabilities}

| 機能 | 対応 |
|---------|----------|
| 永続性 | 🔄 セッションのみ |
| 同期 | ✅ あり |
| 変更の監視 | ✅ あり（同じタブの変更のみ。タブ間の同期なし） |
| 検索 | ✅ あり |
| 列挙 | ✅ あり |
| 容量 | ブラウザーと端末の空き容量による |
| 性能 | 🚀 速い |
| TTL への対応 | ✅ あり（手動） |
| 一括処理への対応 | ✅ あり |
| トランザクションへの対応 | ❌ なし |

:::info 共有のストレージ領域：キーの所有
この領域は、同じオリジンのほかのすべてのスクリプトと共有されています。3.0.0 以降、アダプターは初期状態でキーに `strata:` の接頭辞を付けます。さらに 2.9.0 以降は、保存された `StorageValue` のラッパーも確認しているため、`keys()`、TTL の巡回、`clear()` が、このライブラリの書いていないデータに触れることはありません。ほかの何かがここに書いたキーは、設計として `keys()` から見えません。`setLogLevel('debug')` にすると、読み飛ばされたものがわかります。詳しい説明：[設定 ▸ キーの所有](../../../configuration.md#key-ownership)。
:::

## 使い方 {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use sessionStorage
await storage.set('sessionData', data, { storage: 'sessionStorage' });
```

## 設定 {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    sessionStorage: {
      prefix: 'session_'
    }
  }
});
```

### 設定オプション {#configuration-options}

- `prefix`（文字列）：物理キーの接頭辞です。インスタンス全体の既定値は `strata:` で、このアダプターのオプションが優先されます。シリアライズのコールバックは `StrataConfig` に含まれません。

## 機能 {#features}

### タブごとの分離 {#tab-isolation}

```typescript
// Each tab has its own sessionStorage
// Tab 1
await storage.set('tabId', 'tab1', { storage: 'sessionStorage' });

// Tab 2 (different tab)
const tabId = await storage.get('tabId', { storage: 'sessionStorage' });
console.log(tabId); // null - different session
```

### セッション中の永続性 {#session-persistence}

```typescript
// Data survives page refresh within the same tab
await storage.set('formProgress', { step: 3 }, { 
  storage: 'sessionStorage' 
});

// After page refresh (same tab)
const progress = await storage.get('formProgress', { 
  storage: 'sessionStorage' 
});
console.log(progress); // { step: 3 }
```

### 自動の後片付け {#automatic-cleanup}

```typescript
// No manual cleanup needed - cleared when tab closes
await storage.set('tempData', data, { storage: 'sessionStorage' });
// Automatically cleared when user closes the tab
```

## 使う場面 {#use-cases}

### 1. 複数ステップのフォーム {#1-multi-step-forms}

```typescript
class FormWizard {
  private currentStep = 1;
  private formKey = 'wizard_data';
  
  async saveStep(stepData: unknown) {
    const existing = await this.getFormData();
    const updated = {
      ...existing,
      [`step${this.currentStep}`]: stepData,
      currentStep: this.currentStep,
      lastUpdated: Date.now()
    };
    
    await storage.set(this.formKey, updated, {
      storage: 'sessionStorage'
    });
  }
  
  async getFormData() {
    return await storage.get(this.formKey, {
      storage: 'sessionStorage'
    }) || {};
  }
  
  async nextStep() {
    this.currentStep++;
    await this.saveStep({ step: this.currentStep });
  }
  
  async submitForm() {
    const formData = await this.getFormData();
    await api.submitForm(formData);
    
    // Clear after submission
    await storage.remove(this.formKey, {
      storage: 'sessionStorage'
    });
  }
}
```

### 2. 買い物のセッション {#2-shopping-session}

```typescript
class SessionCart {
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.sessionId = cart.sessionId || generateSessionId();
    
    await storage.set('session_cart', cart, {
      storage: 'sessionStorage'
    });
  }
  
  async getCart() {
    return await storage.get('session_cart', {
      storage: 'sessionStorage'
    }) || { items: [], sessionId: null };
  }
  
  async convertToUser(userId: string) {
    const sessionCart = await this.getCart();
    
    // Move to persistent storage
    await storage.set(`cart:${userId}`, sessionCart, {
      storage: 'localStorage'
    });
    
    // Clear session cart
    await storage.remove('session_cart', {
      storage: 'sessionStorage'
    });
  }
}
```

### 3. ログイン中のページの一時的な状態 {#3-temporary-signed-in-page-state}

ここに置くのは、選択中のタブや途中の検索のように、作り直せる画面の状態だけにしてください。認証情報の管理は認証システムに任せます。`sessionStorage` の値はページのスクリプトから読めるため、ユーザーがログインしていることの証明にはなりません。

### 4. ページの状態の管理 {#4-page-state-management}

```typescript
class PageStateManager {
  async saveScrollPosition(page: string) {
    await storage.set(`scroll:${page}`, {
      x: window.scrollX,
      y: window.scrollY,
      timestamp: Date.now()
    }, {
      storage: 'sessionStorage'
    });
  }
  
  async restoreScrollPosition(page: string) {
    const position = await storage.get(`scroll:${page}`, {
      storage: 'sessionStorage'
    });
    
    if (position) {
      window.scrollTo(position.x, position.y);
    }
  }
  
  async saveFilters(filters: FilterOptions) {
    await storage.set('page_filters', filters, {
      storage: 'sessionStorage'
    });
  }
  
  async getFilters() {
    return await storage.get('page_filters', {
      storage: 'sessionStorage'
    });
  }
}
```

## ストレージの動作 {#storage-behavior}

### タブの複製 {#tab-duplication}

```typescript
// When duplicating a tab, sessionStorage is copied
// Original tab
await storage.set('data', { value: 1 }, { 
  storage: 'sessionStorage' 
});

// Duplicated tab starts with same data
const data = await storage.get('data', { 
  storage: 'sessionStorage' 
});
console.log(data); // { value: 1 }

// But changes are independent
await storage.set('data', { value: 2 }, { 
  storage: 'sessionStorage' 
});
// Original tab still has { value: 1 }
```

### ページ移動時の動作 {#navigation-behavior}

```typescript
// SessionStorage persists across:
// - Page refresh (F5)
// - Navigation within same origin
// - History back/forward

// SessionStorage is cleared when:
// - Tab is closed
// - Browser is closed
// - New tab is opened (even to same URL)
```

## ベストプラクティス {#best-practices}

### 1. 一時的な状態に使う {#1-use-for-temporary-state}

```typescript
// Good: Temporary form data
await storage.set('formDraft', draft, { 
  storage: 'sessionStorage' 
});

// Bad: User preferences (use localStorage)
await storage.set('theme', 'dark', { 
  storage: 'localStorage' // Better choice
});
```

### 2. 復元の手段を作る {#2-implement-recovery}

```typescript
class SessionManager {
  async getOrCreate(key: string, factory: () => Promise<unknown>) {
    let value = await storage.get(key, { 
      storage: 'sessionStorage' 
    });
    
    if (!value) {
      value = await factory();
      await storage.set(key, value, { 
        storage: 'sessionStorage' 
      });
    }
    
    return value;
  }
}

// Usage
const sessionId = await sessionManager.getOrCreate(
  'sessionId',
  async () => generateSessionId()
);
```

### 3. 機密データを片付ける {#3-clean-up-sensitive-data}

```typescript
// Clear recreatable session data explicitly on sign-out.
class SecureSession {
  async logout() {
    await storage.clear({ storage: 'sessionStorage', prefix: 'session_' });
  }
}
```

### 4. タブ間のやり取りに対応する {#4-handle-tab-communication}

```typescript
// Since sessionStorage doesn't sync between tabs,
// use localStorage or BroadcastChannel for tab communication

class TabCoordinator {
  async setLeaderTab() {
    const tabId = generateTabId();
    
    // Store in session
    await storage.set('tabId', tabId, {
      storage: 'sessionStorage'
    });
    
    // Announce to other tabs via localStorage
    await storage.set('activeTab', tabId, {
      storage: 'localStorage',
      ttl: 5000 // 5 second heartbeat
    });
  }
}
```

## 性能の最適化 {#performance-optimization}

### 1. 保存する大きさを抑える {#1-minimize-storage-size}

```typescript
// SessionStorage has same size limits as localStorage
// Keep data compact

interface CompactSession {
  id: string;
  s: number; // start time
  u: number; // last update
  d: unknown; // data
}

// Use short keys for frequently accessed data
await storage.set('s', compactSession, {
  storage: 'sessionStorage'
});
```

### 2. 操作をまとめる {#2-batch-operations}

```typescript
// Batch multiple operations
const updates = [
  { key: 'view1', value: data1 },
  { key: 'view2', value: data2 },
  { key: 'view3', value: data3 }
];

for (const { key, value } of updates) {
  await storage.set(key, value, { 
    storage: 'sessionStorage' 
  });
}
```

## セキュリティについての考慮 {#security-considerations}

### 1. セッショントークン {#1-session-tokens}

ブラウザーに保存されたユーザーエージェント、オリジン、有効期限のフィールドを、正しいログインの証明として扱わないでください。サーバーは、保護されたリクエストのたびに、自身のセッションまたはアクセストークンを検証する必要があります。使い回せる認証情報をブラウザーのストレージに置くのは避けてください。

### 2. データの機密性 {#2-data-sensitivity}

```typescript
// Be cautious with sensitive data
// SessionStorage is accessible via JavaScript

// Encryption requires a password supplied separately from browser storage.
await storage.set('sensitiveData', data, {
  storage: 'sessionStorage',
  encrypt: true,
  encryptionPassword: sessionKey
});
```

## LocalStorage との比較 {#comparison-with-localstorage}

| 機能 | SessionStorage | LocalStorage |
|---------|---------------|---------------|
| 永続性 | タブのセッション | 恒久的 |
| 共有範囲 | タブごと | ドメイン全体 |
| 容量 | ブラウザーによる | ブラウザーによる |
| 使う場面 | 一時的な状態 | ユーザーの設定 |
| 自動の後片付け | あり（タブを閉じたとき） | なし |

## 移行の進め方 {#migration-strategy}

```typescript
// Graceful fallback when sessionStorage unavailable
const sessionFallback = ['sessionStorage', 'memory'];

await storage.set('data', value, {
  storage: sessionFallback
});

// Detect private browsing mode
function hasSessionStorage() {
  try {
    const test = '__test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
```

## 関連項目 {#see-also}

- [ストレージアダプターの概要](../README.md)
- [LocalStorage アダプター](./localstorage.md) - 永続的なストレージ
- [Memory アダプター](./memory.md) - 永続しない代わりの選択肢
