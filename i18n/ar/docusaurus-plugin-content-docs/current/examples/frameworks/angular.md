---
description: "استخدام Strata Storage في Angular: إعداد بلا Provider، والوحدة التقليدية، وحقن الخدمة، وpipes، والنماذج التفاعلية، والتكامل مع Observable."
---

# أمثلة إطار Angular

استخدام Strata Storage مع تطبيقات Angular.

## التثبيت {#installation}

```bash
yarn add strata-storage
```

`@angular/core` و`@angular/forms` اعتماديتان نظيرتان اختياريتان (`>= 21.0.6`).

## إعداد بلا Provider (موصى به، 2.5.0+) {#provider-free-setup-recommended-250}

في تطبيقات Angular المستقلة، تسجل `provideStrata()` خدمة `StrataService` للحقن. يُمرر إليها مثيل منشأ مسبقًا (نمط بلا Provider) أو كائن إعدادات؛ وكلاهما مدعوم. ويُحفظ المثيل في رمز الحقن `STRATA_INSTANCE`.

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

تتيح `StrataService` عمليات التخزين على هيئة Observables من RxJS، ولا تعمل إلا بعد التهيئة:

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

تصدر `watch(key)` القيمة الحالية وتصدرها من جديد عند كل تغيير؛ وينتهي `ready$` عند اكتمال تهيئة المثيل.

## إعداد قائم على الوحدات (تقليدي) {#module-based-setup-classic}

لا يزال مسار NgModule يعمل. تبني `StrataModule.forRoot(config)` مثيلًا من الإعدادات وتوفر `StrataService` و`storage`/`ttl` من pipes والموجّه `[strataStorage]`.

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

## حقن الخدمة {#service-injection}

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

## ‏Pipes {#pipes}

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

## نماذج تفاعلية مع التخزين {#reactive-forms-with-storage}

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

## التكامل مع Observable {#observable-integration}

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

## انظر أيضًا {#see-also}

- [مثال خدمات Angular](../angular-services.md)
- [أمثلة React](./react.md)
- [أمثلة Vue](./vue.md)