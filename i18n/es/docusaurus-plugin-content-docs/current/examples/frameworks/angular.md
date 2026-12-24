---
description: "Usa Strata Storage en Angular: preparación sin provider, el módulo clásico, inyección del servicio, pipes, formularios reactivos y la integración observable."
---

# Ejemplos con Angular

Cómo usar Strata Storage en aplicaciones Angular.

## Instalación {#installation}

```bash
yarn add strata-storage
```

`@angular/core` y `@angular/forms` son dependencias peer opcionales (`>= 21.0.6`).

## Preparación sin provider (recomendada, 2.5.0+) {#provider-free-setup-recommended-250}

En apps de Angular independientes, `provideStrata()` registra `StrataService` para inyectarlo. Pasa una instancia ya creada (patrón sin provider) o un objeto de configuración: se admiten ambos. La instancia se guarda en el token de inyección `STRATA_INSTANCE`.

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

`StrataService` ofrece las operaciones de almacenamiento como Observables de RxJS, que esperan a la inicialización:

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

`watch(key)` emite el valor actual y vuelve a emitir con cada cambio; `ready$` se resuelve cuando la instancia está inicializada.

## Preparación con módulos (clásica) {#module-based-setup-classic}

La vía con NgModule sigue funcionando. `StrataModule.forRoot(config)` crea una instancia a partir de la configuración y proporciona `StrataService`, los pipes `storage`/`ttl` y la directiva `[strataStorage]`.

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

## Inyección del servicio {#service-injection}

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

## Formularios reactivos con almacenamiento {#reactive-forms-with-storage}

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

## Integración observable {#observable-integration}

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

## Ver también {#see-also}

- [Ejemplo de servicios de Angular](../angular-services.md)
- [Ejemplos de React](./react.md)
- [Ejemplos de Vue](./vue.md)