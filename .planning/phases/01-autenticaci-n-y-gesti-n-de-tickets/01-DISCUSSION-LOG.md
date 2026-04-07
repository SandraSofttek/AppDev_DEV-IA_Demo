# Phase 1: Autenticación y Gestión de Tickets - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-07
**Phase:** 1-autenticacion-y-gestion-de-tickets
**Areas discussed:** Estrategia de autenticación, Esquema de datos, UI de lista de tickets, UI de detalle de ticket, UX de búsqueda y filtros

---

## Estrategia de autenticación

| Option | Description | Selected |
|--------|-------------|----------|
| Email + Password (recomendado) | El usuario ingresa solo email y password. Rol asignado automáticamente como Cliente | ✓ |
| OAuth2 (Google/GitHub) | Login con Google/GitHub además de email/password. Requiere configuración OAuth en PocketBase | |
| Híbrido (ambos) | Ambos: email/password básico + opción OAuth para quienes prefieran terceros | |

**User's choice:** Email + Password (recomendado)
**Notes:** Login básico con email y password. Rol Cliente por defecto.

---

## Persistencia de sesión

| Option | Description | Selected |
|--------|-------------|----------|
| Cookies httpOnly (recomendado) | Token JWT en cookie httpOnly. Más seguro contra XSS | ✓ |
| localStorage | Token JWT almacenado en localStorage. Más simple pero vulnerable a XSS | |
| Híbrido | Ambos mecanismos soportados, el cliente decide cuál usar | |

**User's choice:** Cookies httpOnly (recomendado)
**Notes:** Seguridad preferida - cookies httpOnly previenen XSS.

---

## Recuperación de contraseña

| Option | Description | Selected |
|--------|-------------|----------|
| Email reset flow (recomendado) | El usuario ingresa email, se envía link de recuperación. Click cambia password | ✓ |
| Genérico (seguro) | Solo muestra mensaje genérico 'si existe cuenta, se envió email' para prevenir enumeration | |
| Explicito | Muestra si el email existe o no en el sistema | |

**User's choice:** Email reset flow (recomendado)
**Notes:** Flow estándar de recuperación por email.

---

## Estructura de usuarios

| Option | Description | Selected |
|--------|-------------|----------|
| users + roles (recomendado) | Una colección 'users' con campo role (cliente/agente/supervisor). Relaciones a tickets | ✓ |
| Colecciones separadas | Colecciones separadas: clientes, agentes, supervisores. Cada una con campos específicos | |

**User's choice:** users + roles (recomendado)
**Notes:** Colección única de usuarios con campo role.

---

## Colecciones de tickets

| Option | Description | Selected |
|--------|-------------|----------|
| Tickets en una colección (recomendado) | Una colección tickets con estados/prioridades/categorías como campos select. Datos en una tabla | ✓ |
| Tickets por estado | Colecciones separadas por estado (nuevos, en_proceso, resueltos, etc.) | |

**User's choice:** Tickets en una colección (recomendado)
**Notes:** Una sola colección con todos los tickets.

---

## Colecciones de comentarios

| Option | Description | Selected |
|--------|-------------|----------|
| Una colección (recomendado) | Colección comments con campo 'es_interno' booleano. Filtro en API para excluir internos de clientes | ✓ |
| Colecciones separadas | Dos colecciones: comentarios_publicos y comentarios_internos | |

**User's choice:** Una colección (recomendado)
**Notes:** Campo booleano es_interno para distinguir tipos.

---

## UI de lista de tickets

| Option | Description | Selected |
|--------|-------------|----------|
| Cards | Cada ticket como tarjeta con título, estado, prioridad, fecha. Más visual y limpio | |
| Tabla/Listado (recomendado) | Filas tipo tabla con más campos visibles. Mejor para comparar múltiples tickets | ✓ |
| Grid | Grid de tarjetas pequeñas tipo grid de problemas | |

**User's choice:** Tabla/Listado
**Notes:** Preferido para comparar múltiples tickets.

---

## UI de detalle de ticket

| Option | Description | Selected |
|--------|-------------|----------|
| Drawer (recomendado) | Abre a la derecha como panel lateral. Mantiene contexto de lista | ✓ |
| Página completa | Página completa. Más espacio pero pierde contexto de lista | |
| Modal | Modal superpuesto. Para vistas rápidas sin abandonar lista | |

**User's choice:** Drawer (recomendado)
**Notes:** Mantiene contexto de la lista.

---

## Ubicación de filtros

| Option | Description | Selected |
|--------|-------------|----------|
| Sidebar (recomendado) | Barra lateral izquierda con todos los filtros. Más espacio para opciones | ✓ |
| Dropdown/Filter bar | Dropdown en el header con opciones de filtro. Más compacto | |

**User's choice:** Sidebar (recomendado)
**Notes:** Más espacio para opciones de filtro.

---

## Búsqueda de tickets

| Option | Description | Selected |
|--------|-------------|----------|
| En tiempo real (recomendado) | Se ejecuta al escribir con debounce (300ms). Resultados en tiempo real | ✓ |
| Con botón | Usuario escribe y presiona Enter o botón para buscar | |

**User's choice:** En tiempo real (recomendado)
**Notes:** Búsqueda con debounce de 300ms.

---

## Agent's Discretion

- Detalles de validación de formularios (mensajes de error específicos)
- Diseño de iconos y badges para estados/prioridades
- Comportamiento exacto del drawer (ancho, animaciones)
- Nombres de columnas en la tabla y orden

## Deferred Ideas

Ninguno — discusión stayed dentro del scope de la fase.