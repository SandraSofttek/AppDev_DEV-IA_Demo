# Phase 1: Autenticación y Gestión de Tickets - Context

**Gathered:** 2026-04-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Implementar autenticación, creación y gestión básica de tickets para clientes y agentes. Incluye registro/login, CRUD de tickets, comentarios públicos/internos, búsqueda avanzada con filtros.

</domain>

<decisions>
## Implementation Decisions

### Autenticación
- **D-01:** Login con Email + Password (no OAuth por ahora)
- **D-02:** Sesión persistida con Cookies httpOnly (más seguro contra XSS)
- **D-03:** Flow de recuperación: Email reset (envía link al email)
- **D-04:** Rol Cliente por defecto al registrarse
- **D-05:** Validación de password: 8+ caracteres, 1 mayúscula, 1 minúscula, 1 número, 1 símbolo

### Esquema de Datos
- **D-06:** Colección única 'users' con campo 'role' (cliente/agente/supervisor)
- **D-07:** Colección única 'tickets' con estados/prioridades/categorías como campos select
- **D-08:** Colección única 'comments' con campo booleano 'es_interno' para distinguir públicos de internos
- **D-09:** Ticket number generado automáticamente con formato TKT-YYYY-NNNNN

### UI - Lista de Tickets
- **D-10:** Vista como Tabla/Listado (filas con múltiples campos visibles)
- **D-11:** Paginación: 10 tickets por página
- **D-12:** Indicadores visuales por prioridad y label de estado

### UI - Detalle de Ticket
- **D-13:** Apertura en Drawer (panel lateral) - mantiene contexto de lista
- **D-14:** Muestra título, descripción, estado, prioridad, categoría, comentarios, historial

### UX - Búsqueda y Filtros
- **D-15:** Filtros en Sidebar izquierda
- **D-16:** Búsqueda en tiempo real con debounce (300ms)
- **D-17:** Filtros por estado, prioridad, categoría
- **D-18:** Búsqueda por ticket_number y texto libre
- **D-19:** Filtros se mantienen al paginar

### Agent's Discretion
- Detalles de validación de formularios (mensajes de error específicos)
- Diseño de iconos y badges para estados/prioridades
- Comportamiento exacto del drawer (ancho, animaciones)
- Nombres de columnas en la tabla y orden

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specs
- `prd-helpdesk.md` — PRD completo del proyecto
- `.planning/PROJECT.md` — Definición del proyecto y constraints
- `.planning/REQUIREMENTS.md` — Requisitos AUTH-01 a AUTH-06, TICK-01 a TICK-09, CMNT-01 a CMNT-04, GTA-01 a GTA-08, BUSQ-01 a BUSQ-05

### Skills
- `.agents/skills/pocketbase-best-practices/SKILL.md` — PocketBase best practices para colecciones, auth, queries, realtime
- `.agents/skills/pocketbase-best-practices/rules/auth-password.md` — Políticas de password
- `.agents/skills/pocketbase-best-practices/rules/auth-token-management.md` — Gestión de tokens y cookies
- `.agents/skills/pocketbase-best-practices/rules/coll-relations.md` — Relaciones entre colecciones
- `.agents/skills/pocketbase-best-practices/references/collection-design.md` — Diseño de colecciones

### Next.js
- `.agents/skills/next-best-practices/SKILL.md` — Next.js best practices

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- No código existente aún — proyecto vacío

### Established Patterns
- Stack definido: Next.js 14+ (App Router), shadcn/ui, Tailwind, PocketBase 0.22+, Zod, Recharts
- Skill de PocketBase disponible para guiar decisiones de schema y auth

### Integration Points
- PocketBase como backend: auth, db, file storage
- Next.js como frontend con App Router
- shadcn/ui para componentes base

</code_context>

<specifics>
## Specific Ideas

- Formato ticket_number: TKT-YYYY-NNNNN (ej. TKT-2026-00001)
- Adjuntos: máximo 3 archivos por ticket, 5MB cada uno, tipos: png, jpeg, pdf, zip
- Auto-cierre: tickets resueltos cierran automáticamente después de 48h

</specifics>

<deferred>
## Deferred Ideas

### Reviewed Todos (not folded)
Ninguno — primera fase, no hay todos previos.

</deferred>

---

*Phase: 01-autenticacion-y-gestion-de-tickets*
*Context gathered: 2026-04-07*