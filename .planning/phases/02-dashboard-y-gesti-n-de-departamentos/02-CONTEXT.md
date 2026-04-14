# Phase 2: Dashboard y Gestión de Departamentos - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Implementar dashboard de métricas para supervisores y gestión de departamentos. Incluye CRUD de departamentos, asignación de agentes, dashboard con KPIs de tickets y listado de tickets abiertos > 7 días.

</domain>

<decisions>
## Implementación Decisions

### UI - Lista de Departamentos
- **D-01:** Vista como Tabla/Listado (filas con múltiples campos visibles)
- **D-02:** Columnas: nombre, descripción, contact_email, estado (active), acciones

### UI - Formulario de Departamento
- **D-03:** Apertura en Drawer (panel lateral) - mantiene contexto de lista
- **D-04:** campos: name, description, contact_email, active

### UI - Dashboard Layout
- **D-05:** Cards superiores con KPIs (tickets por estado)
- **D-06:** Detalle por debajo: distribución por prioridad, carga por agente, tiempo promedio
- **D-07:** Sección final: tickets abiertos > 7 días

### UI - Dashboard Visualización
- **D-08:** Números + Badges (no charts complejos)
- **D-09:** Indicadores visuales color-coded por estado/prioridad

### Agent's Discretion
- Diseño exacto de badges y colores
- Nombres de columnas y orden en la tabla
- Ancho y animaciones del drawer
- Detalles de validación de formularios

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specs
- `prd-helpdesk.md` — PRD completo del proyecto
- `.planning/PROJECT.md` — Definición del proyecto
- `.planning/REQUIREMENTS.md` — Requisitos DEPT-01 a DEPT-06, DSB-01 a DSB-06

### Phase 1 Context
- `.planning/phases/01-autenticaci-n-y-gesti-n-de-tickets/01-CONTEXT.md` — Decisiones de UI previas

### Skills
- `.agents/skills/pocketbase-best-practices/SKILL.md` — PocketBase best practices
- `.agents/skills/pocketbase-best-practices/rules/auth-password.md` — Políticas de password
- `.agents/skills/next-best-practices/SKILL.md` — Next.js best practices

</canonical_refs>

.code_context
## Existing Code Insights

### Reusable Assets
- Card component: `src/components/ui/card.tsx`
- Table component: `src/components/ui/table.tsx`
- Badge component: `src/components/ui/badge.tsx`
- Drawer component: No existe aún — verificar si shadcn lo tiene
- TicketList: `src/components/TicketList.tsx` — patrón de tabla

### Established Patterns
- Stack: Next.js 14+ (App Router), shadcn/ui, Tailwind, PocketBase
- UI的一致: usar Card para KPIs, Table para listas
- Drawer para detalles (heredado de Phase 1 para detalle de tickets)

### Integration Points
- API routes en `/api/departments` ya existe
- Dashboard actual (`src/components/Dashboard.tsx`) redirige por rol
- Nuevas métricas se conectan a queries de PocketBase

</code_context>

<specifics>
## Specific Ideas

- Cards de KPIs: mostrar conteos por estado (NUEVO, EN_PROCESO, PENDIENTE, RESUELTO, CERRADO)
- Badges de estado: colors sesuai estado
- Tickets > 7 días: fecha_creacion < hoy - 7 días Y estado != CERRADO

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-dashboard-y-gestion-de-departamentos*
*Context gathered: 2026-04-13*