---
description: "Angular में Strata Storage: बिना Provider का सेटअप, पुराना मॉड्यूल वाला तरीक़ा, सर्विस इंजेक्ट करना, पाइप, रिएक्टिव फ़ॉर्म और Observable के साथ इस्तेमाल।"
---

# Angular फ़्रेमवर्क के उदाहरण

Angular ऐप में Strata Storage का इस्तेमाल।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage
```

`@angular/core` और `@angular/forms` वैकल्पिक peer dependency हैं (`>= 21.0.6`)।

## बिना Provider का सेटअप (सुझाया गया, 2.5.0+) {#provider-free-setup-recommended-250}

स्टैंडअलोन Angular ऐप में `provideStrata()`, `StrataService` को इंजेक्शन के लिए रजिस्टर करता है। इसे पहले से बना इंस्टेंस (बिना Provider वाला तरीक़ा) या कॉन्फ़िगरेशन ऑब्जेक्ट दें; दोनों चलते हैं। इंस्टेंस `STRATA_INSTANCE` इंजेक्शन टोकन में रहता है।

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

`StrataService` स्टोरेज के काम RxJS Observable के रूप में देता है, जो शुरुआत पूरी होने तक रुकते हैं:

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

`watch(key)` मौजूदा वैल्यू भेजता है और बदलाव होने पर फिर भेजता है; इंस्टेंस शुरू हो जाने पर `ready$` पूरा होता है।

## मॉड्यूल वाला सेटअप (पुराना तरीक़ा) {#module-based-setup-classic}

NgModule वाला तरीक़ा अब भी चलता है। `StrataModule.forRoot(config)` कॉन्फ़िगरेशन से इंस्टेंस बनाता है और `StrataService`, `storage`/`ttl` पाइप और `[strataStorage]` डायरेक्टिव देता है।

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

## सर्विस इंजेक्ट करना {#service-injection}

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

## पाइप {#pipes}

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

## स्टोरेज वाले रिएक्टिव फ़ॉर्म {#reactive-forms-with-storage}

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

## Observable के साथ {#observable-integration}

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

## यह भी देखें {#see-also}

- [Angular सर्विस का उदाहरण](../angular-services.md)
- [React के उदाहरण](./react.md)
- [Vue के उदाहरण](./vue.md)