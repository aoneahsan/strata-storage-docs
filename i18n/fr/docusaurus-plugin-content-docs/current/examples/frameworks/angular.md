---
description: "Strata Storage dans Angular : mise en place sans provider, module classique, injection du service, pipes, formulaires réactifs et observables."
---

# Exemples pour le framework Angular

Utiliser Strata Storage dans des applications Angular.

## Installation {#installation}

```bash
yarn add strata-storage
```

`@angular/core` et `@angular/forms` sont des dépendances peer facultatives (`>= 21.0.6`).

## Mise en place sans provider (recommandée, 2.5.0+) {#provider-free-setup-recommended-250}

Pour les applications Angular autonomes, `provideStrata()` enregistre `StrataService` pour l’injection. Passez une instance déjà créée (modèle sans provider) ou un objet de configuration : les deux sont pris en charge. L’instance est gardée dans le jeton d’injection `STRATA_INSTANCE`.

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

`StrataService` expose les opérations de stockage sous forme d’Observables RxJS, qui attendent l’initialisation :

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

`watch(key)` émet la valeur actuelle puis émet de nouveau à chaque changement ; `ready$` se résout une fois l’instance initialisée.

## Mise en place par module (classique) {#module-based-setup-classic}

La voie NgModule fonctionne toujours. `StrataModule.forRoot(config)` construit une instance à partir de la configuration et fournit `StrataService`, les pipes `storage`/`ttl` et la directive `[strataStorage]`.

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

## Injection du service {#service-injection}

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

## Formulaires réactifs avec stockage {#reactive-forms-with-storage}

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

## Intégration des observables {#observable-integration}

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

## Voir aussi {#see-also}

- [Exemple de services Angular](../angular-services.md)
- [Exemples React](./react.md)
- [Exemples Vue](./vue.md)