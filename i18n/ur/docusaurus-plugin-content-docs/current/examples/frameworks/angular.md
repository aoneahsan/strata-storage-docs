---
description: "Angular میں Strata Storage: provider کے بغیر سیٹ اپ، پرانا ماڈیول، سروس injection،‏ pipes،‏ reactive فارمز اور Observable کے ساتھ استعمال۔"
---

# Angular فریم ورک کی مثالیں

Angular ایپس میں Strata Storage کا استعمال۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage
```

`@angular/core` اور `@angular/forms` اختیاری peer ڈیپنڈنسیز ہیں (`>= 21.0.6`)۔

## provider کے بغیر سیٹ اپ (یہی تجویز کیا جاتا ہے، 2.5.0+) {#provider-free-setup-recommended-250}

standalone Angular ایپس میں `provideStrata()`، injection کے لیے `StrataService` رجسٹر کرتا ہے۔ پہلے سے بنا ہوا انسٹنس دیں (provider کے بغیر والا طریقہ) یا کنفیگریشن آبجیکٹ؛ دونوں کی سپورٹ ہے۔ انسٹنس `STRATA_INSTANCE` نام کے injection ٹوکن میں رہتا ہے۔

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

`StrataService` اسٹوریج کے کام RxJS Observables کی شکل میں دیتی ہے، جو انسٹنس شروع ہونے کا انتظار کرتے ہیں:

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

`watch(key)` موجودہ ویلیو دیتا ہے اور تبدیلی پر دوبارہ بھیجتا ہے؛ `ready$` انسٹنس شروع ہو جانے پر پورا ہوتا ہے۔

## ماڈیول والا سیٹ اپ (پرانا طریقہ) {#module-based-setup-classic}

NgModule کا راستہ اب بھی چلتا ہے۔ `StrataModule.forRoot(config)` کنفیگریشن سے انسٹنس بناتا ہے اور `StrataService`، `storage`/`ttl` pipes اور `[strataStorage]` ڈائریکٹو دیتا ہے۔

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

## سروس injection {#service-injection}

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

## Pipes {#pipes}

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

## اسٹوریج کے ساتھ reactive فارمز {#reactive-forms-with-storage}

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

## Observable کے ساتھ استعمال {#observable-integration}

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

## یہ بھی دیکھیں {#see-also}

- [Angular سروسز کی مثال](../angular-services.md)
- [React کی مثالیں](./react.md)
- [Vue کی مثالیں](./vue.md)