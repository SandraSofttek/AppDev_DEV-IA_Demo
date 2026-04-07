# Help Desk - Sistema de Gestión de Tickets

## What This Is

Sistema centralizado de gestión de tickets de soporte técnico para TechSupport Solutions S.A. Permite a clientes crear tickets de soporte, agentes gestionarlos y supervisores monitorear el rendimiento del equipo mediante dashboards y métricas.

## Core Value

Centralizar y automatizar la gestión de solicitudes de soporte técnico para mejorar la eficiencia del equipo y la satisfacción del cliente.

## Requirements

### Validated

(Ninguno aún — construir para validar)

### Active

- [ ] Sistema de autenticación con roles (Cliente, Agente, Supervisor)
- [ ] Gestión de departamentos
- [ ] Creación y ciclo de vida de tickets
- [ ] Sistema de comentarios (públicos e internos)
- [ ] Historial de cambios (auditoría)
- [ ] Dashboard de métricas para supervisores
- [ ] Búsqueda avanzada y filtros
- [ ] Paginación de resultados

### Out of Scope

- Chat en tiempo real (websockets) — alta complejidad
- Integración con pasarelas de pago — no es parte del negocio
- Reportes en PDF — puede implementarse después
- Notificaciones por email — puede implementarse después
- Modo oscuro — puede implementarse después

## Context

**Organización:** TechSupport Solutions S.A. — empresa de servicios tecnológicos que brinda soporte a múltiples clientes corporativos.

**Problema actual:** La gestión se realiza mediante correos y hojas de cálculo, generando:
- Pérdida de solicitudes
- Duplicación de esfuerzos
- Sin métricas de tiempo de respuesta
- Clientes sin visibilidad del estado
- Supervisores sin métricas de desempeño

**Stack tecnológico definido:**
- Frontend: Next.js 14+ (App Router)
- UI: shadcn/ui + Tailwind CSS
- Backend/DB: PocketBase 0.22+
- Validación: Zod + React Hook Form
- Gráficas: Recharts

## Constraints

- **Tech Stack**: Next.js + shadcn/ui + PocketBase — ya definido en PRD
- **Adjuntos**: Máximo 3 archivos por ticket, 5MB cada uno, tipos: png, jpeg, pdf, zip
- **Ticket Number Format**: TKT-YYYY-NNNNN (ej. TKT-2026-00001)
- **Auto-cierre**: Tickets resueltos cierran automáticamente después de 48h

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Stack Next.js + PocketBase | Definido en PRD | — Pending |
| shadcn/ui para componentes | Definido en PRD | — Pending |
| Formato TKT-YYYY-NNNNN | Legible y escalable | — Pending |

---

*Last updated: 2026-04-07 after initialization*

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state