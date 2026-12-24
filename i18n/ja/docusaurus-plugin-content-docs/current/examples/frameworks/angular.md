---
description: "Angular で Strata Storage を使う：プロバイダー不要の準備、従来のモジュール、サービスの注入、パイプ、リアクティブフォーム、Observable との連携。"
---

# Angular のサンプル

Angular アプリで Strata Storage を使う方法です。

## インストール {#installation}

```bash
yarn add strata-storage
```

`@angular/core` と `@angular/forms` は任意のピア依存です（`>= 21.0.6`）。

## プロバイダー不要の準備（推奨、2.5.0 以降） {#provider-free-setup-recommended-250}

スタンドアロンの Angular アプリでは、`provideStrata()` が `StrataService` を注入できるように登録します。作成済みのインスタンス（プロバイダー不要の形）と設定オブジェクトのどちらも渡せます。インスタンスは `STRATA_INSTANCE` という注入トークンに入ります。

```typescript
// main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { defineStorage } from 'strata-storage';
import { provideStrata } from 'strata-storage/angular';
import { AppComponent } from './app/app.component';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });

bootstrapApplication(AppComponent, {
  providers: [
    provideStrata(storage),
    // or, to let it build the instance from config:
    // provideStrata({ defaultStorages: ['indexedDB', 'localStorage'] }),
  ],
});
```

`StrataService` は、ストレージの操作を RxJS の Observable として提供し、初期化が終わってから実行します。

```typescript
import { Component, OnInit } from '@angular/core';
import { StrataService } from 'strata-storage/angular';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  template: `<div *ngIf="user">{{ user.name }}</div>`,
})
export class UserProfileComponent implements OnInit {
  user: any;

  constructor(private storage: StrataService) {}

  ngOnInit() {
    // get() returns Observable<T | null>
    this.storage.get('current-user').subscribe((u) => (this.user = u));
  }

  updateUser(data: any) {
    this.storage.set('current-user', data).subscribe(() => (this.user = data));
  }
}
```

`watch(key)` は今の値を流し、変更のたびに流し直します。`ready$` は、インスタンスが初期化されると解決します。

## モジュールを使う準備（従来の方法） {#module-based-setup-classic}

NgModule を使う方法も、これまでどおり動きます。`StrataModule.forRoot(config)` は設定からインスタンスを作り、`StrataService`、`storage`/`ttl` パイプ、`[strataStorage]` ディレクティブを提供します。

```typescript
import { NgModule } from '@angular/core';
import { StrataModule } from 'strata-storage/angular';

@NgModule({
  imports: [
    StrataModule.forRoot({
      defaultStorages: ['indexedDB', 'localStorage'],
    }),
  ],
})
export class AppModule {}
```

## サービスの注入 {#service-injection}

```typescript
import { Component, OnInit } from '@angular/core';
import { StrataService } from 'strata-storage/angular';

@Component({
  selector: 'app-user-profile',
  template: `
    <div *ngIf="user">
      <h2>{{ user.name }}</h2>
      <p>{{ user.email }}</p>
    </div>
  `
})
export class UserProfileComponent implements OnInit {
  user: any;

  constructor(private storage: StrataService) {}

  async ngOnInit() {
    this.user = await this.storage.get('current-user');
  }

  async updateUser(data: any) {
    await this.storage.set('current-user', data);
    this.user = data;
  }
}
```

## パイプ {#pipes}

```typescript
@Component({
  template: `
    <div>
      <!-- Async storage pipe -->
      <p>Username: {{ 'username' | storage | async }}</p>
      
      <!-- TTL pipe -->
      <p>Expires in: {{ 'session' | ttl | async }}</p>
    </div>
  `
})
export class ExampleComponent {}
```

## リアクティブフォームとストレージ {#reactive-forms-with-storage}

```typescript
import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { StrataService } from 'strata-storage/angular';

@Component({
  selector: 'app-settings',
  template: `
    <form [formGroup]="settingsForm" (ngSubmit)="save()">
      <label>
        <input type="checkbox" formControlName="darkMode">
        Dark Mode
      </label>
      <label>
        <input type="checkbox" formControlName="notifications">
        Notifications
      </label>
      <button type="submit">Save</button>
    </form>
  `
})
export class SettingsComponent {
  settingsForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private storage: StrataService
  ) {
    this.settingsForm = this.fb.group({
      darkMode: [false],
      notifications: [true]
    });
    
    this.loadSettings();
  }

  async loadSettings() {
    const saved = await this.storage.get('settings');
    if (saved) {
      this.settingsForm.patchValue(saved);
    }
  }

  async save() {
    await this.storage.set('settings', this.settingsForm.value);
  }
}
```

## Observable との連携 {#observable-integration}

```typescript
import { Component } from '@angular/core';
import { StrataService } from 'strata-storage/angular';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-todo-list',
  template: `
    <ul>
      <li *ngFor="let todo of todos$ | async">
        {{ todo.text }}
      </li>
    </ul>
  `
})
export class TodoListComponent {
  todos$: Observable<any[]>;

  constructor(private storage: StrataService) {
    this.todos$ = this.storage.watch('todos', []);
  }
}
```

## 関連項目 {#see-also}

- [Angular サービスのサンプル](../angular-services.md)
- [React のサンプル](./react.md)
- [Vue のサンプル](./vue.md)