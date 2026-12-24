---
description: "Ejemplos de Strata Storage agrupados por necesidad: llamadas básicas, cifrado, TTL, plataformas web y nativas, bindings de frameworks y casos reales."
---

# Ejemplos de Strata Storage

Este directorio contiene ejemplos prácticos de cómo usar Strata Storage en distintas situaciones.

## Ejemplos básicos {#basic-examples}

- [Uso básico](./basic-usage.md) - Operaciones get/set simples
- [Configuración](./configuration.md) - Distintas opciones de configuración
- [Manejo de errores](./error-handling.md) - Cómo tratar los errores de almacenamiento

## Ejemplos de funciones {#feature-examples}

- [Cifrado](./encryption.md) - Guardar datos de forma segura
- [Compresión](./compression.md) - Ejemplos de compresión de datos
- [TTL y vencimiento](./ttl-expiration.md) - Datos que vencen solos
- [Sincronización entre pestañas](./cross-tab-sync.md) - Varias pestañas al día
- [Consultas](./queries.md) - Consultas de datos avanzadas
- [Migraciones](./migrations.md) - Ejemplos de migración de datos

## Ejemplos por plataforma {#platform-examples}

- [Aplicación web](./web-app.md) - Uso en el navegador
- [React Native](./react-native.md) - Hasta dónde llega el paquete y alternativas
- [App de Capacitor](./capacitor-app.md) - Uso del plugin de Capacitor
- [Aplicación Ionic](./ionic-app.md) - Integración con el framework Ionic

## Ejemplos por framework {#framework-examples}

- [Hooks de React](./react-hooks.md) - Uso de la integración con React
- [Composables de Vue](./vue-composables.md) - Integración con Vue 3
- [Servicios de Angular](./angular-services.md) - Integración con Angular

## Ejemplos avanzados {#advanced-examples}

- [Varios almacenes](./multi-storage.md) - Usar varios tipos de almacenamiento
- [Optimización del rendimiento](./performance.md) - Mejorar la velocidad
- [Funcionamiento sin conexión](./offline-support.md) - Apps que funcionan primero sin conexión
- [Sincronización de datos](./data-sync.md) - Sincronizar con el backend

## Ejemplos de casos reales {#real-world-examples}

- [Autenticación de usuarios](./user-auth.md) - Sesiones del servidor y estado de interfaz local
- [Carrito de compras](./shopping-cart.md) - Gestión del carrito en una tienda en línea
- [Persistencia de formularios](./form-persistence.md) - Guardar el avance de un formulario
- [Gestión de caché](./cache-management.md) - Caché de respuestas de una API
- [Seguimiento de analítica](./analytics.md) - Guardar datos de analítica

## Ejecutar los ejemplos {#running-examples}

Algunas páginas muestran fragmentos completos; otras muestran una parte del flujo de una aplicación y necesitan tus propios datos, tu servidor o la preparación de tu framework. Empieza con la escritura y lectura verificada en el navegador:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

Para ver una aplicación completa, abre la [app de demostración](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) en el repositorio.
